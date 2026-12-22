import * as standing from "./stats.mjs";
import { codes, leagues, domestic, seasonLabel } from "./competitions.mjs";
export { codes };
// ESPN exposes both specific statuses and the broader pre/in/post state.
/** @param {import("./types").ESPNStatus} status
 * @returns {{state:import("./types").State,status?:string,detail?:string}} */
export function matchState({ type = {}, displayClock, clock, period } = {}) {
  const { name = "", state, completed, shortDetail, detail } = type;
  if (/CANCEL/.test(name)) return { state: "cancelled" };
  if (/POSTPONED/.test(name))
    return { state: "postponed", status: "Postponed" };
  if (/SUSPENDED|ABANDONED|INTERRUPTED/.test(name))
    return { state: "suspended", status: "Suspended" };
  const info = [name, shortDetail, detail].join(" ");
  if (completed || state === "post" || /FINAL|FULL_TIME/.test(name)) {
    return {
      state: "final",
      detail: /PENAL|SHOOTOUT|_PEN\b|\bpens?\b/i.test(info)
        ? "pens"
        : /EXTRA_TIME|extra time|AET/i.test(info)
          ? "AET"
          : undefined,
    };
  }
  if (
    state === "in" ||
    /IN_PROGRESS|HALFTIME|HALF_TIME|FIRST_HALF|SECOND_HALF/.test(name)
  ) {
    const minute = shortDetail?.match(/\d+(?:\+\d+)?['′]/)?.[0];
    return {
      state: "live",
      detail: /half[ _-]?time|\bHT\b/i.test(info)
        ? "HT"
        : minute ||
          displayClock ||
          (clock
            ? Math.ceil(clock / 60) + "'"
            : shortDetail || detail || (period ? "Period " + period : "")),
    };
  }
  return { state: "scheduled" };
}

export function withState(game) {
  const state =
    game.state ??
    (game.done ? "final" : game.status?.toLowerCase() || "scheduled");
  return { ...game, state, done: state === "final" };
}

/** @param {import("./types").Game[]} previous
 * @returns {import("./types").Competition} */
export function normalize(c, y, a, b, s, archive = false, previous = []) {
  const league = leagues.includes(codes.indexOf(c));
  const domesticLeague = domestic.includes(codes.indexOf(c));
  const changes = [...a.events, ...b.events]
    .filter(
      (e) =>
        e.season.year === y &&
        // Paris FC and Lyon were both disqualified after the abandoned tie.
        !(c === "fra.coupe_de_france" && e.date === "2021-12-17T20:00Z") &&
        (!c.startsWith("uefa.") || !/qualifying|^playoff/.test(e.season.slug)),
    )
    .map((e) => {
      const m = e.competitions[0];
      // Some historical winners still have a scheduled status. Ligue 1
      // confirmed the interrupted Nantes–Toulouse draw on 27 May 2026.
      const historicalFinal =
        archive &&
        (m.competitors.some((t) => t.winner) ||
          (c === "fra.1" &&
            e.date === "2026-05-17T19:00Z" &&
            e.status.type.name === "STATUS_ABANDONED"));
      const mapped = matchState(e.status);
      /** @type {ReturnType<typeof matchState>} */
      const result =
        historicalFinal && mapped.state !== "final"
          ? { state: "final" }
          : mapped;
      return {
        date: e.date,
        venue: m.venue?.fullName,
        endDate: e.endDate ?? m.endDate,
        ...result,
        timeTBD: m.timeValid === false || !!result.status || undefined,
        round: e.season.slug,
        done: result.state === "final",
        note: m.notes?.[0]?.headline,
        teams: m.competitors.map((t, i) => ({
          id: t.team.id,
          name: t.team.displayName,
          logo: t.team.logo,
          score: t.score,
          win:
            archive && domesticLeague
              ? Number(t.score) > Number(m.competitors[1 - i].score)
              : t.winner,
          pens: t.shootoutScore,
        })),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const gameKey = (game) =>
    game.date.slice(0, 10) + ":" + game.teams.map((t) => t.id).join("-");
  const replaced = new Set(changes.map(gameKey));
  if (previous.length && !changes.length) throw Error("No matchday update");
  const kept = changes.filter((game) => game.state !== "cancelled");
  const games = previous.length
    ? [...previous.filter((g) => !replaced.has(gameKey(g))), ...kept].sort(
        (a, b) => a.date.localeCompare(b.date),
      )
    : kept;
  const groups = s?.children;
  const table = groups?.flatMap((group) => {
    if (group.standings.season != null && Number(group.standings.season) !== y)
      throw Error("Wrong season");

    return group.standings.entries
      .map(({ team, stats, note }) => {
        const values = Object.fromEntries(
          stats.map((x) => [x.name, x.displayValue]),
        );
        // The ESPN final table omitted the confirmed draw, moving Toulouse below Lorient.
        // https://www.fcnantes.com/articles/20252026/classement.php
        if (archive && c === "fra.1" && y === 2025) {
          if (["165", "179"].includes(team.id) && values.gamesPlayed === "33") {
            values.gamesPlayed = "34";
            values.ties = String(Number(values.ties) + 1);
            values.points = String(Number(values.points) + 1);
          }
          if (team.id === "179") values.rank = "9";
          if (team.id === "273") values.rank = "10";
        }
        const matches = games.filter((m) =>
          m.teams.some((t) => t.id === team.id),
        );
        return {
          id: team.id,
          group: groups.length > 1 ? group.name : undefined,
          name: team.displayName,
          logo: team.logos[0].href,
          zone: note?.description,
          stats: [
            "rank",
            "gamesPlayed",
            "wins",
            "ties",
            "losses",
            "pointsFor",
            "pointsAgainst",
            "pointDifferential",
            "points",
          ].map((k) => values[k]),
          form: matches
            .filter(
              (m) =>
                m.done &&
                (!c.startsWith("uefa.") ||
                  ["league-phase", "group-stage"].includes(m.round)) &&
                m.round !== "relegation-playoff",
            )
            .slice(-5)
            .map((m) => {
              let w = m.teams.find((t) => t.win);
              return !w ? "D" : w.id === team.id ? "W" : "L";
            }),
          next: matches.find((m) => !m.done),
        };
      })
      .sort((a, b) => Number(standing.rank(a)) - Number(standing.rank(b)));
  });
  if (archive && games.some((game) => !game.done))
    throw Error("Unfinished archive");
  if (!games.length || (league && !table?.length)) throw Error("Empty feed");
  const d = {
    updated: Date.now(),
    year: y,
    season: seasonLabel(y),
    table,
    games,
  };
  return d;
}
