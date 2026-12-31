// Convert provider statuses, fixtures and standings into the same shape for
// full builds, live merges and archived seasons.
import * as standing from "./stats.mjs";
import { codes, leagues, domestic, seasonLabel } from "./competitions.mjs";
// ESPN exposes both specific statuses and the broader pre/in/post state.
/** Maps ESPN status payloads to normalized match state, display status, and clock/result detail.
 * @param {import("./types").ESPNStatus} status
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

export { withState } from "./withState.mjs";

/**
 * Converts ESPN scoreboard events for a season into chronologically sorted fixtures.
 * Applies documented archive corrections where ESPN kept historical results marked abandoned or scheduled.
 * @param code ESPN competition code.
 * @param year Season start year.
 * @param firstYear First calendar year scoreboard payload.
 * @param secondYear Second calendar year scoreboard payload.
 * @param archive Whether normalizing a completed historical season.
 */
function seasonGames(code, year, firstYear, secondYear, archive) {
  const domesticLeague = domestic.includes(codes.indexOf(code));
  return [...firstYear.events, ...secondYear.events]
    .filter(
      (event) =>
        event.season.year === year &&
        (code !== "usa.1" || !event.name?.includes("All-Stars")) &&
        // Paris FC and Lyon were both disqualified after the abandoned tie.
        !(
          code === "fra.coupe_de_france" && event.date === "2021-12-17T20:00Z"
        ) &&
        (!code.startsWith("uefa.") ||
          !/qualifying|^playoff/.test(event.season.slug)),
    )
    .map((event) => {
      const match = event.competitions[0];
      // Some historical winners still have a scheduled status. Ligue 1
      // confirmed the interrupted Nantes–Toulouse draw on 27 May 2026.
      const historicalFinal =
        archive &&
        (match.competitors.some((t) => t.winner) ||
          (code === "fra.1" &&
            event.date === "2026-05-17T19:00Z" &&
            event.status.type.name === "STATUS_ABANDONED"));
      const mapped = matchState(event.status);
      /** @type {ReturnType<typeof matchState>} */
      const result =
        historicalFinal && mapped.state !== "final"
          ? { state: "final" }
          : mapped;
      return {
        date: event.date,
        venue: match.venue?.fullName,
        endDate: event.endDate ?? match.endDate,
        ...result,
        timeTBD: match.timeValid === false || !!result.status || undefined,
        round: event.season.slug,
        done: result.state === "final",
        note: match.notes?.[0]?.headline,
        eventId: event.id,
        teams: match.competitors.map((t, i) => ({
          id: t.team.id,
          name: t.team.displayName,
          logo: t.team.logo,
          score: t.score,
          win:
            archive && domesticLeague
              ? Number(t.score) > Number(match.competitors[1 - i].score)
              : t.winner,
          pens: t.shootoutScore,
        })),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Merges updated matchday fixtures into a previous schedule, dropping cancelled entries after using their keys to evict stale fixtures.
 * @param changes
 * @param previous
 */
function mergeGames(changes, previous) {
  const gameKey = (game) =>
    game.date.slice(0, 10) + ":" + game.teams.map((t) => t.id).join("-");
  const replaced = new Set(changes.map(gameKey));
  if (previous.length && !changes.length) throw Error("No matchday update");
  const kept = changes.filter((game) => game.state !== "cancelled");
  return previous.length
    ? [...previous.filter((g) => !replaced.has(gameKey(g))), ...kept].sort(
        (a, b) => a.date.localeCompare(b.date),
      )
    : kept;
}

/**
 * Normalizes ESPN standings entries, attaches last-5 form and next fixture, and applies documented archive fixes.
 * @param code ESPN competition code.
 * @param year Season start year.
 * @param standings ESPN standings response.
 * @param games Normalized fixture list for deriving form and next match.
 * @param archive Whether normalizing a completed historical season.
 */
function standingsTable(code, year, standings, games, archive) {
  const groups = standings?.children;
  return groups?.flatMap((group) => {
    if (
      group.standings.season != null &&
      Number(group.standings.season) !== year
    )
      throw Error("Wrong season");

    return group.standings.entries
      .map(({ team, stats, note }) => {
        const values = Object.fromEntries(
          stats.map((x) => [x.name, x.displayValue]),
        );
        // The ESPN final table omitted the confirmed draw, moving Toulouse below Lorient.
        // https://www.fcnantes.com/articles/20252026/classement.php
        if (archive && code === "fra.1" && year === 2025) {
          if (["165", "179"].includes(team.id) && values.gamesPlayed === "33") {
            values.gamesPlayed = "34";
            values.ties = String(Number(values.ties) + 1);
            values.points = String(Number(values.points) + 1);
          }
          if (team.id === "179") values.rank = "9";
          if (team.id === "273") values.rank = "10";
        }
        const matches = games.filter((game) =>
          game.teams.some((t) => t.id === team.id),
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
              (game) =>
                game.done &&
                (code !== "usa.1" || game.round === "regular-season") &&
                (!code.startsWith("uefa.") ||
                  ["league-phase", "group-stage"].includes(game.round)) &&
                game.round !== "relegation-playoff",
            )
            .slice(-5)
            .map((game) => {
              const winner = game.teams.find((t) => t.win);
              return !winner ? "D" : winner.id === team.id ? "W" : "L";
            }),
          next: matches.find((game) => !game.done),
        };
      })
      .sort((a, b) => Number(standing.rank(a)) - Number(standing.rank(b)));
  });
}

/** Normalizes ESPN scoreboard and standings payloads into Ludos's shared competition shape.
 * @param {import("./types").Game[]} previous
 * @returns {import("./types").Competition} */
export function normalize(
  code,
  year,
  firstYear,
  secondYear,
  standings,
  archive = false,
  previous = [],
) {
  const league = leagues.includes(codes.indexOf(code));

  const changes = seasonGames(code, year, firstYear, secondYear, archive);
  const games = mergeGames(changes, previous);
  const table = standingsTable(code, year, standings, games, archive);
  if (archive && games.some((game) => !game.done))
    throw Error("Unfinished archive");
  if (!games.length || (league && !table?.length)) throw Error("Empty feed");
  return {
    updated: Date.now(),
    year,
    season: seasonLabel(year, codes.indexOf(code)),
    table,
    games,
  };
}
