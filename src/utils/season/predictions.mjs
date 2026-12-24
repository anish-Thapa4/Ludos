// The fixture key is persisted. Include occurrence so repeated meetings stay distinct.
import { numberOrZero } from "./standings.mjs";
export const fixtureId = (code, season, g, occurrence = 0) =>
  `${code}:${season}:${g.teams[0].id}-${g.teams[1].id}:${occurrence}`;
// Predictions: 3 exact, 1 outcome. Pens never change the score.
export function predictionPoints(pick, game) {
  if (!game?.done) return null;
  const [h, a] = game.teams.map((t) => numberOrZero(t.score));
  if (pick.home === h && pick.away === a) return 3;
  return Math.sign(pick.home - pick.away) === Math.sign(h - a) ? 1 : 0;
}
export const predictionLocked = (game, now = Date.now()) =>
  !game ||
  game.done ||
  (game.state && game.state !== "scheduled") ||
  game.timeTBD ||
  Date.parse(game.date) <= now;
