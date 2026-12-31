import { estimate, resultsBefore } from "./estimate.mjs";
import { resolveFixture, predictionLocked } from "./predictions.mjs";
import { eventKey } from "./scenarioStorage.mjs";
import { rows } from "./standings.mjs";
import { simulate } from "./simulation.mjs";

export function remainingGames(competition, now = Date.now()) {
  const ids = new Set(competition.table.map((t) => t.id));
  return competition.games.filter(
    (game) =>
      !predictionLocked(game, now) &&
      !/play-?off/i.test(game.round) &&
      game.teams.every((t) => ids.has(t.id)),
  );
}

export function personalScores(competition, picks) {
  const scores = new Map();
  for (const pick of picks) {
    const game = resolveFixture(competition, pick);
    if (game) scores.set(game, [pick.pickHome, pick.pickAway]);
  }
  return scores;
}

// Rebase snapshots on today's table. Started or removed fixtures never count twice.
export function projectSeason(competition, games, outcomes, scores) {
  const values = games.map((game) =>
    scores ? scores.get(game) : outcomes[eventKey(game)],
  );
  const count = values.filter(Boolean).length;
  return {
    count,
    rows: count
      ? simulate(competition.table, games, values)
      : rows(competition.table).map((team) => ({
          ...team,
          projectedRank: team.rank,
        })),
  };
}

export function fillSeason(competition, games, outcomes, previous) {
  const next = { ...outcomes };
  for (const game of games) {
    const key = eventKey(game);
    if (next[key]) continue;
    const chances = estimate(
      game,
      competition.games,
      resultsBefore(previous, game.date),
    );
    if (!chances) continue;
    const i = chances.indexOf(Math.max(...chances));
    if (i >= 0) next[key] = ["H", "D", "A"][i];
  }
  return next;
}
