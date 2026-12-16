export const codes = [
  "eng.1",
  "ger.1",
  "esp.1",
  "ita.1",
  "uefa.champions",
  "eng.fa",
  "eng.league_cup",
  "friendly.emirates_cup",
  "eng.charity",
  "ger.dfb_pokal",
  "ger.super_cup",
  "esp.copa_del_rey",
  "esp.super_cup",
  "ita.coppa_italia",
  "ita.super_cup",
];
export function normalize(c, y, a, b, s) {
  const league = codes.indexOf(c) < 5;
  const games = [...a.events, ...b.events]
    .filter(
      (e) =>
        e.season.year === y &&
        (c !== "uefa.champions" || !/qualifying|^playoff/.test(e.season.slug)),
    )
    .map((e) => {
      const m = e.competitions[0];
      return {
        date: e.date,
        timeTBD:
          m.timeValid === false ||
          /postponed|cancelled|suspended/i.test(e.status.type.name) ||
          undefined,
        round: e.season.slug,
        done: e.status.type.completed,
        note: m.notes?.[0]?.headline,
        teams: m.competitors.map((t) => ({
          id: t.team.id,
          name: t.team.displayName,
          logo: t.team.logo,
          score: t.score,
          win: t.winner,
          pens: t.shootoutScore,
        })),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const group = s?.children[0];
  const table = group?.standings.entries.map(({ team, stats, note }) => {
    const values = Object.fromEntries(
      stats.map((x) => [x.name, x.displayValue]),
    );
    const matches = games.filter((m) => m.teams.some((t) => t.id === team.id));
    return {
      id: team.id,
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
        .filter((m) => m.done)
        .slice(-5)
        .map((m) => {
          let w = m.teams.find((t) => t.win);
          return !w ? "D" : w.id === team.id ? "W" : "L";
        }),
      next: matches.find((m) => !m.done),
    };
  });
  if (!games.length || (league && !table?.length)) throw Error("Empty feed");
  const d = {
    updated: Date.now(),
    season:
      c === "uefa.champions"
        ? a.leagues[0].season.displayName
        : group?.name || a.leagues[0].season?.displayName,
    table,
    games,
  };
  return d;
}
