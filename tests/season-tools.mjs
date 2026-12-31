import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../src/data/migrate.mjs";
import { fixtureMeta } from "../src/utils/season/predictions.mjs";
import {
  groupPicks,
  milestones,
  pickedStandings,
  predictionBias,
} from "../src/utils/season/pickReports.mjs";
import {
  cleanOutcomes,
  cleanScenarios,
  eventKey,
} from "../src/utils/season/scenarioStorage.mjs";
import {
  fillSeason,
  personalScores,
  projectSeason,
  remainingGames,
} from "../src/utils/season/seasonScenarios.mjs";

const table = ["One", "Two", "Three"].map((name, i) => ({
  name,
  id: String(i + 1),
  stats: [i + 1, 0, 0, 0, 0, 0, 0, 0, 0],
}));
function game(id, home, away, date, score) {
  const teams = [home, away].map((n, i) => ({
    ...table[n - 1],
    score: score?.[i],
  }));
  return {
    eventId: String(id),
    date: date + "T12:00Z",
    teams,
    done: !!score,
    state: score ? "final" : "scheduled",
  };
}
const games = [
  game(1, 1, 2, "2026-08-01", [2, 0]),
  game(2, 3, 1, "2026-09-01", [3, 3]),
  game(3, 2, 1, "2026-12-01"),
  game(4, 2, 3, "2026-12-10"),
];
const feed = { year: 2026, code: "eng.1", table, games };
const pick = (i, pickHome, pickAway, points) => ({
  ...fixtureMeta(feed, games[i]),
  game: games[i],
  pickHome,
  pickAway,
  points,
  competition: "Premier League",
});
const history = [
  pick(2, 4, 0, null),
  pick(1, 1, 2, 0),
  { ...pick(0, 2, 0, 3), confidence: 3 },
];

test("only scored picks contribute to monthly, per-club and confidence reports", () => {
  const clubs = groupPicks(history, "Clubs");
  assert.deepEqual(
    clubs.map((r) => [r.name, r.picks.length, r.accuracy]),
    [
      ["Two", 1, 100],
      ["One", 2, 50],
      ["Three", 1, 0],
    ],
  );
  assert.deepEqual(
    groupPicks(history, "Month").map((r) => r.accuracy),
    [0, 100],
  );
  assert.deepEqual(
    groupPicks(history, "Confidence").map((r) => r.name),
    ["High", "Unrated"],
  );
  assert.equal(groupPicks(history, "Competition")[0].accuracy, 50);
  assert.deepEqual(
    predictionBias(history).map((r) => r.difference),
    [0, -1, 1, -3],
  );
  assert.deepEqual(
    milestones(history).map(([, n]) => n),
    [1, 1, 1, 1],
  );
  const run = [3, 3, null, 3, 1, 0, 3].map((points) => ({
    points,
    code: "eng.1",
  }));
  assert.deepEqual(
    milestones(run).map(([, n]) => n),
    [4, 3, 4, 1],
  );
});

test("unknown confidence is discarded without erasing older predictions", () => {
  const predictions = [
    history[0],
    history[2],
    { ...history[1], confidence: "high" },
  ];
  assert.deepEqual(migrate({ predictions }).predictions, [
    history[0],
    history[2],
    history[1],
  ]);
});

test("picked standings use matched settled fixtures and skip non-league playoffs", () => {
  const playoff = { ...game(5, 2, 3, "2026-11-11", [5, 0]), round: "play-off" };
  const rows = pickedStandings({ ...feed, games: [...games, playoff] }, [
    ...history,
    { game: playoff, points: 0 },
  ]);
  assert.deepEqual(
    rows.map((r) => [r.team.name, r.played, r.predicted, r.actual]),
    [
      ["One", 2, 6, 4],
      ["Three", 1, 0, 1],
      ["Two", 1, 0, 0],
    ],
  );
});

test("scenario validation preserves legacy event keys and removes invalid entries independently", () => {
  const fallback = eventKey({ ...games[0], eventId: undefined });
  const outcomes = { [fallback]: "A", 3: "H" };
  assert.deepEqual(
    cleanOutcomes({ ...outcomes, outcome: "D", 5: "X", 6: ["A"] }),
    outcomes,
  );
  assert.deepEqual(cleanScenarios(null), []);
  const valid = { name: "Leaders", outcomes };
  assert.deepEqual(
    cleanScenarios([
      null,
      valid,
      valid,
      { name: " ", outcomes },
      { name: "test", outcomes: [] },
    ]),
    [valid],
  );
  assert.equal(
    cleanScenarios(
      Array.from({ length: 10 }, (_, i) => ({ name: String(i), outcomes })),
    ).length,
    5,
  );
});

test("projections rebase on remaining fixtures and use full exact scores only for personal picks", () => {
  const extra = [
    { state: "postponed" },
    { state: "suspended" },
    { timeTBD: true },
    { round: "playoff" },
  ];
  const future = remainingGames(
    {
      ...feed,
      games: [...games, ...extra.map((v) => ({ ...games[2], ...v }))],
    },
    Date.parse("2026-11-15"),
  );
  assert.deepEqual(future, games.slice(2));
  const outcomes = { 1: "H", 3: "H", 4: "D" };
  const sim = projectSeason(feed, future, outcomes);
  assert.equal(sim.count, 2);
  assert.equal(sim.rows[0].pts, 4);
  assert.equal(sim.rows[0].gd, 1);
  const scores = personalScores(feed, history);
  const mine = projectSeason(feed, future, outcomes, scores);
  assert.equal(mine.count, 1);
  assert.equal(mine.rows[0].pts, 3);
  assert.equal(mine.rows[0].gd, 4);
  assert.equal(
    projectSeason(
      feed,
      remainingGames(feed, Date.parse(games[2].date)),
      outcomes,
    ).count,
    1,
  );
  assert.deepEqual(
    projectSeason(feed, [], outcomes).rows.map((t) => t.projectedRank),
    [1, 2, 3],
  );
  assert.deepEqual(table[0].stats, [1, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test("auto-fill preserves manual outcomes and skips insufficient evidence", () => {
  const outcomes = { 3: "A" };
  const future = games.slice(2);
  assert.deepEqual(fillSeason(feed, future, outcomes, []), outcomes);
  const next = fillSeason(feed, future, outcomes, games.slice(0, 2));
  assert.equal(next[3], "A");
  assert(["H", "D", "A"].includes(next[4]));
  assert.deepEqual(outcomes, { 3: "A" });
});
