// The fixture key is persisted. Include occurrence so repeated meetings stay distinct.
import { numberOrZero } from "./standings.mjs";
/**
 * Builds the stable persistence key for a fixture prediction, distinguishing repeated meetings via occurrence.
 * @param {string} code
 * @param {string | number} season
 * @param {object} game
 * @param {number} [occurrence]
 * @returns {string}
 */
export const fixtureId = (code, season, game, occurrence = 0) =>
  `${code}:${season}:${game.teams[0].id}-${game.teams[1].id}:${occurrence}`;
/**
 * Scores a user's prediction against a finished match (3 exact, 1 outcome, 0 otherwise).
 * Ignores penalty shootouts and returns `null` for unfinished matches.
 * @param {{ home: number, away: number }} pick
 * @param {object} game
 * @returns {number | null}
 */
export function predictionPoints(pick, game) {
  if (!game?.done) return null;
  const [home, away] = game.teams.map((t) => numberOrZero(t.score));
  if (pick.home === home && pick.away === away) return 3;
  return Math.sign(pick.home - pick.away) === Math.sign(home - away) ? 1 : 0;
}
export const predictionLocked = (game, now = Date.now()) =>
  !game ||
  game.done ||
  (game.state && game.state !== "scheduled") ||
  game.timeTBD ||
  Date.parse(game.date) <= now;
