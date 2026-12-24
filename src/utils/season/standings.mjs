// The saved standings array follows ESPN column order. Convert display values once before doing arithmetic.
export const numberOrZero = (v) => Number(v) || 0;
/**
 * Converts raw ESPN table rows (positional `stats` array) into numeric objects suitable for arithmetic.
 * @param {Array<object>} [table]
 * @returns {Array<object>}
 */
export const rows = (table = []) =>
  table.map((t) => ({
    id: t.id,
    name: t.name,
    zone: t.zone || "",
    rank: numberOrZero(t.stats[0]),
    played: numberOrZero(t.stats[1]),
    w: numberOrZero(t.stats[2]),
    d: numberOrZero(t.stats[3]),
    l: numberOrZero(t.stats[4]),
    gf: numberOrZero(t.stats[5]),
    ga: numberOrZero(t.stats[6]),
    gd: numberOrZero(t.stats[7]),
    pts: numberOrZero(t.stats[8]),
    form: t.form || [],
  }));
export const scheduled = (g) =>
  !g.done && (!g.state || g.state === "scheduled") && !g.timeTBD;
/**
 * Returns the earliest chronological batch of scheduled fixtures in which no club appears twice.
 * @param {Array<object>} [games]
 * @returns {Array<object>}
 */
export function nextRound(games = []) {
  const seen = new Set();
  const fixtures = [];
  for (const game of games.toSorted((a, b) => a.date.localeCompare(b.date))) {
    if (!scheduled(game)) continue;
    if (game.teams.some((team) => seen.has(team.id))) break;
    for (const team of game.teams) seen.add(team.id);
    fixtures.push(game);
  }
  return fixtures;
}

/**
 * Returns the first applicable headline stakes sentence for a scheduled match without assuming tie-break rules.
 * @param {Array<object>} table
 * @param {object} game
 * @returns {string}
 */
export function stakes(table, game) {
  if (!table?.length || !scheduled(game)) return "";
  const standings = rows(table);
  const [home, away] = game.teams.map((team) =>
    standings.find((row) => row.id === team.id),
  );
  if (!home || !away) return "";
  const leader = standings[0];
  for (const [club, opponent] of [
    [home, away],
    [away, home],
  ]) {
    if (
      club.id !== leader.id &&
      club.pts + 3 > leader.pts &&
      leader.id !== opponent.id
    )
      return `Win could take ${club.name} top, depending on results elsewhere`;
    if (
      club.id === leader.id &&
      club.pts - 3 >= Math.max(...standings.slice(1).map((row) => row.pts))
    )
      return `${club.name} stay top whatever happens this round`;
    const below = standings.find(
      (row) => row.rank > club.rank && row.zone !== club.zone,
    );
    if (club.zone && below && club.pts + 1 > below.pts + 3)
      return `A point keeps ${club.name} in the ${club.zone} places as the table stands`;
    const gap = Math.abs(club.pts - opponent.pts);
    if (gap <= 3 && club.rank > 1)
      return `${club.name} and ${opponent.name} are separated by ${gap} point${gap === 1 ? "" : "s"}`;
  }
  return "";
}
