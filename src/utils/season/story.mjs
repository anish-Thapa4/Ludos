import { rows, scheduled, numberOrZero } from "./standings.mjs";
// Replay a club's season from final games. Position is approximate
// (unequal games played, deductions, tiebreakers) and must be labelled so.
export function seasonStory(table, games = [], clubId) {
  const standings = rows(table);
  const ids = standings.map((team) => team.id);
  const pts = Object.fromEntries(ids.map((id) => [id, 0]));

  const all = games
    .filter((g) => g.done)
    .sort((a, b) => a.date.localeCompare(b.date));
  const mine = all.filter((game) =>
    game.teams.some((team) => team.id === clubId),
  );
  const history = [],
    results = [];
  let nextResult = 0;
  for (const g of mine) {
    while (nextResult < all.length && all[nextResult].date <= g.date) {
      const [a, b] = all[nextResult++].teams,
        sa = numberOrZero(a.score),
        sb = numberOrZero(b.score);
      if (pts[a.id] != null) pts[a.id] += sa > sb ? 3 : sa === sb ? 1 : 0;
      if (pts[b.id] != null) pts[b.id] += sb > sa ? 3 : sa === sb ? 1 : 0;
    }
    const me = g.teams.find((t) => t.id === clubId);
    const opp = g.teams.find((t) => t.id !== clubId);
    results.push(
      numberOrZero(me.score) > numberOrZero(opp.score)
        ? "W"
        : numberOrZero(me.score) === numberOrZero(opp.score)
          ? "D"
          : "L",
    );
    history.push(Object.values(pts).filter((p) => p > pts[clubId]).length + 1);
  }
  let streak = 0;
  for (let i = results.length - 1; i >= 0 && results[i] === results.at(-1); i--)
    streak++;
  const row = standings.find((r) => r.id === clubId);
  const next5 = games
    .filter((g) => scheduled(g) && g.teams.some((t) => t.id === clubId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)
    .map(
      (g) =>
        standings.find((r) => r.id === g.teams.find((t) => t.id !== clubId)?.id)
          ?.rank,
    )
    .filter(Boolean);
  return {
    history,
    results,
    played: mine.length,
    streak: results.length ? `${streak}${results.at(-1)}` : "",
    deduction: row ? row.pts - (pts[clubId] || 0) : 0,
    next5AvgRank: next5.length
      ? Math.round(next5.reduce((a, b) => a + b, 0) / next5.length)
      : null,
    next5Count: next5.length,
  };
}
