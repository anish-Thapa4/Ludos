// Optional manual refresh. Only the small facts needed by the international
// view leave this script. Official row order preserves competition tie-breaks.
import { readFile, writeFile } from "node:fs/promises";
const directory = process.argv[2];
const localized = (names) =>
  ["EN", "DE", "ES", "FR", "PT"].map((lang) => names[lang] || names.EN);
const pair = (value) => value && [value.home, value.away];
for (const [id, years] of [
  [2014, [2027, 2025, 2023]],
  [3, [2028, 2024, 2020, 2016]],
]) {
  for (const year of years) {
    const slug = (id === 3 ? "euro" : "nations") + "-" + year;
    async function source(table) {
      if (directory)
        return JSON.parse(
          await readFile(
            directory +
              "/uefa-" +
              (table ? "table-" : "") +
              id +
              ":" +
              year +
              ".json",
            "utf8",
          ),
        );
      const address = table
        ? "standings.uefa.com/v1/standings"
        : "match.uefa.com/v5/matches";
      const reply = await fetch(
        "https://" +
          address +
          "?competitionId=" +
          id +
          "&seasonYear=" +
          year +
          (table ? "" : "&limit=500&offset=0"),
        { signal: AbortSignal.timeout(30000) },
      );
      if (!reply.ok) throw Error(slug + " unavailable");
      return reply.json();
    }
    const [fixtures, standings] = await Promise.all([
      source(false),
      source(true),
    ]);
    const teams = {},
      rounds = {},
      groups = {};
    function team(t) {
      const code = t.countryCode || t.id;
      teams[code] = localized(t.translations.displayName);
      return code;
    }
    const key = (g) => g.metaData.groupName.replace(/^Group /, "");
    const games = [];
    for (const m of fixtures) {
      if (
        m.status === "CANCELED" ||
        (id === 3 && year !== 2028 && m.competitionPhase !== "TOURNAMENT")
      )
        continue;
      const home = team(m.homeTeam),
        away = team(m.awayTeam);
      const group = m.group ? key(m.group) : null;
      const stage = m.round.metaData.name;
      if (!group) rounds[stage] = localized(m.round.translations.name);
      // UEFA awarded Romania a 3–0 win after abandonment on 15 Nov 2024.
      // https://www.uefa.com/uefanationsleague/news/028a-1a23b4c739a8-07fe752f503f-1000--2024-25-nations-league-all-the-results/
      const awarded = String(m.id) === "2040157";
      const result = awarded
        ? [3, 0]
        : m.status === "FINISHED"
          ? pair(m.score.total)
          : null;
      const date = m.kickOffTime.dateTime || m.kickOffTime.date;
      const referee = m.referees?.find((r) => r.role === "REFEREE")?.person;
      const events = Object.entries(m.playerEvents ?? {})
        .flatMap(([type, items]) =>
          items.map((e) => ({
            type,
            kind: e.goalType,
            minute: e.time?.minute,
            added: e.time?.injuryMinute,
            team: String(e.teamId) === String(m.homeTeam.id) ? home : away,
            player: e.player?.internationalName,
            playerId: e.player?.id,
          })),
        )
        .sort((a, b) => a.minute - b.minute || (a.added ?? 0) - (b.added ?? 0));
      games.push({
        id: String(m.id),
        attendance: m.matchAttendance,
        referee: referee?.translations?.name?.EN,
        events: events.length ? events : undefined,
        date,
        home,
        away,
        group,
        stage: group ? +m.matchday.sequenceNumber : stage,
        result,
        pen: pair(m.score?.penalty),
        aggregate: pair(m.score?.aggregate),
        awarded: awarded || undefined,
        venue: m.stadium?.translations?.name?.EN,
      });
      if (group) groups[group] ??= [];
    }
    games.sort((a, b) => a.date.localeCompare(b.date));
    for (const { group, items } of standings) {
      if (!groups[key(group)]) continue;
      groups[key(group)] = items
        .filter((r) => r.played > 0)
        .map((r) => [
          team(r.team),
          r.played,
          r.won,
          r.drawn,
          r.lost,
          r.goalsFor,
          r.goalsAgainst,
          r.totalPoints ?? r.points,
        ]);
    }
    if (!games.length || !Object.keys(groups).length)
      throw Error("Missing tournament " + slug);
    if (slug === "nations-2027") {
      const codes = Object.keys(teams)
        .filter((code) => /^[A-Z]{3}$/.test(code))
        .sort()
        .join(" ");
      await writeFile(
        new URL("../src/data/nationalTeams.mjs", import.meta.url),
        'export const nationalTeams = new Set("' + codes + '".split(" "));\n',
      );
    }
    const data = {
      updated: new Date().toISOString().slice(0, 10),
      teams,
      rounds,
      groups,
      games,
    };
    await writeFile(
      new URL("../src/pages/international/" + slug + ".json", import.meta.url),
      JSON.stringify(data) + "\n",
    );
  }
}
