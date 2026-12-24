// The fixture key is persisted. Include occurrence so repeated meetings stay distinct.
import { numberOrZero } from "./standings.mjs";
export const fixtureId = (code, season, game, occurrence = 0) =>
  `${code}:${season}:${game.teams[0].id}-${game.teams[1].id}:${occurrence}`;
// Predictions: 3 exact, 1 outcome. Pens never change the score.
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
