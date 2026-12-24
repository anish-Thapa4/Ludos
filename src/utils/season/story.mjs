import { rows, scheduled, numberOrZero } from "./standings.mjs";
/**
 * Replays completed league results chronologically to reconstruct a club's approximate rank history and form.
 * Ranks ignore deductions and tie-breakers, so callers must present the curve as approximate.
 * @param {Array<object>} table
 * @param {Array<object>} [games]
 * @param {string} clubId
 * @returns {{ history: number[], results: string[], played: number, streak: string, deduction: number, next5AvgRank: number | null, next5Count: number }}
 */
export function seasonStory(table, games = [], clubId) {
  const standings = rows(table);
  const ids = standings.map((team) => team.id);
  const pts = Object.fromEntries(ids.map((id) => [id, 0]));

  const completed = games
    .filter((g) => g.done)
    .sort((a, b) => a.date.localeCompare(b.date));
  const clubGames = completed.filter((game) =>
    game.teams.some((team) => team.id === clubId),
  );
  const history = [],
    results = [];
  let nextResult = 0;
  for (const game of clubGames) {
    // Apply all simultaneous results before recording this club’s rank.
    while (
      nextResult < completed.length &&
      completed[nextResult].date <= game.date
    ) {
      const [home, away] = completed[nextResult++].teams,
        homeGoals = numberOrZero(home.score),
        awayGoals = numberOrZero(away.score);
      if (pts[home.id] != null)
        pts[home.id] +=
          homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0;
      if (pts[away.id] != null)
        pts[away.id] +=
          awayGoals > homeGoals ? 3 : homeGoals === awayGoals ? 1 : 0;
    }
    const club = game.teams.find((t) => t.id === clubId);
    const opponent = game.teams.find((t) => t.id !== clubId);
    results.push(
      numberOrZero(club.score) > numberOrZero(opponent.score)
        ? "W"
        : numberOrZero(club.score) === numberOrZero(opponent.score)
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
    .map((game) => {
      const opponent = game.teams.find((team) => team.id !== clubId);
      return standings.find((row) => row.id === opponent?.id)?.rank;
    })
    .filter(Boolean);
  return {
    history,
    results,
    played: clubGames.length,
    streak: results.length ? `${streak}${results.at(-1)}` : "",
    deduction: row ? row.pts - (pts[clubId] || 0) : 0,
    next5AvgRank: next5.length
      ? Math.round(next5.reduce((a, b) => a + b, 0) / next5.length)
      : null,
    next5Count: next5.length,
  };
}
