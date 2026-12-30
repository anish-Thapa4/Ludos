// The fixture key is persisted. Include occurrence so repeated meetings stay distinct.
function meetings(feed, home, away) {
  return feed.games
    .filter((g) => g.teams[0].id === home && g.teams[1].id === away)
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Never assign an occurrence from a directory preview. It may omit
// an earlier meeting between the same two sides.
export function fixtureMeta(feed, game) {
  if (!feed || feed.file || feed.archived) return;
  const [home, away] = game.teams;
  const occurrence = meetings(feed, home.id, away.id).findIndex((g) =>
    g.eventId && game.eventId
      ? g.eventId === game.eventId
      : g.date === game.date,
  );
  if (occurrence < 0) return;
  const { code, year: season } = feed;
  return {
    id: fixtureId(code, season, game, occurrence),
    code,
    season,
    homeId: home.id,
    awayId: away.id,
    home: home.name,
    away: away.name,
    date: game.date,
  };
}

export function resolveFixture(feed, item) {
  if (
    !feed ||
    feed.file ||
    item.season !== feed.year ||
    feed.code !== item.code
  )
    return;
  const pair = meetings(feed, item.homeId, item.awayId);
  return pair.length === 1 ? pair[0] : pair.find((g) => g.date === item.date);
}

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
  if (
    !game?.done ||
    !game.teams.every((t) => t.score != null && /^\d+$/.test(t.score))
  )
    return null;
  const [home, away] = game.teams.map((t) => Number(t.score));
  if (pick.home === home && pick.away === away) return 3;
  return Math.sign(pick.home - pick.away) === Math.sign(home - away) ? 1 : 0;
}
export const predictionLocked = (game, now = Date.now()) =>
  !game ||
  game.done ||
  (game.state && game.state !== "scheduled") ||
  game.timeTBD ||
  !(Date.parse(game.date) > now);
