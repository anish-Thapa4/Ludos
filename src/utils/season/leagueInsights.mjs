import { completed, recordFor } from "./matchStats.mjs";

// Each of the five domestic leagues plays one regular-season game per
// home/away pairing. An extra relegation play-off must not alter the table.
export function leagueResults({ table, games }) {
  const clubs = new Map(table.map((team) => [team.id, 0]));
  const seen = new Set();
  const days = new Set();
  const results = [];
  for (const game of completed(games, []).sort(
    (a, b) => Date.parse(a.date) - Date.parse(b.date),
  )) {
    const [home, away] = game.teams.map((team) => team.id);
    const key = home + ":" + away;
    // Group simultaneous fixtures and late kickoffs by the same local
    // calendar dates the fixture list uses.
    const day = new Date(game.date).setHours(0, 0, 0, 0);
    if (
      !Number.isFinite(day) ||
      /play-?off/i.test(game.round) ||
      !clubs.has(home) ||
      !clubs.has(away) ||
      home === away ||
      seen.has(key)
    )
      continue;
    clubs.set(home, clubs.get(home) + 1);
    clubs.set(away, clubs.get(away) + 1);
    seen.add(key);
    days.add(day);
    results.push({ game, day });
  }
  return {
    results,
    days: [...days],
    incomplete: table.some(
      (team) => Number(team.stats[1]) > clubs.get(team.id),
    ),
  };
}

// Apply the venue and date before taking each club's own last N results.
// A club with no games cannot lead a goals-against or points-per-match table.
export function leagueRankings(
  table,
  results,
  {
    through = Infinity,
    venue = 0,
    limit = 0,
    metric = "points",
    opponents,
  } = {},
) {
  const byClub = new Map(table.map((team) => [team.id, []]));
  for (const { game, day } of results) {
    if (day > through) break;
    game.teams.forEach((team, index) => {
      if (
        (!venue || venue === index + 1) &&
        (!opponents || opponents.has(game.teams[1 - index].id))
      )
        byClub.get(team.id).push(game);
    });
  }
  const rows = [];
  for (const team of table) {
    const matches = byClub.get(team.id).slice(-limit);
    const record = recordFor(matches, team.id);
    if (!record) continue;
    const draws = matches.filter(
      ({ teams: [home, away] }) => Number(home.score) === Number(away.score),
    ).length;
    const points = record.wins * 3 + draws;
    rows.push({
      team,
      matches,
      ...record,
      points,
      draws,
      losses: matches.length - record.wins - draws,
      ppg: points / matches.length,
      gd: record.goals - record.against,
    });
  }

  const direction = metric === "against" ? 1 : -1;
  return rows.sort(
    (a, b) =>
      direction * (a[metric] - b[metric]) ||
      b.points - a.points ||
      b.gd - a.gd ||
      b.goals - a.goals ||
      a.team.name.localeCompare(b.team.name),
  );
}
