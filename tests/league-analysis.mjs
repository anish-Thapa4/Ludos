import test from "node:test";
import assert from "node:assert/strict";
import {
  leagueRankings,
  leagueResults,
} from "../src/utils/season/leagueInsights.mjs";
import {
  clubProgress,
  leagueBalance,
  leagueRecords,
  raceBounds,
} from "../src/utils/season/leagueAnalysis.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const teams = ["A", "B", "C", "D"].map((id, i) => ({
  id,
  name: id,
  stats: [i + 1, 2],
}));
function game(home, away, h, a, day = 1) {
  return {
    date: new Date(2026, 7, day, 12).toISOString(),
    done: true,
    teams: [
      { id: home, score: String(h) },
      { id: away, score: String(a) },
    ],
  };
}
const games = [
  game("B", "A", 0, 1),
  game("C", "D", 3, 0),
  game("A", "C", 2, 2, 2),
  game("D", "B", 0, 1, 2),
];
const { results, days } = leagueResults({ table: teams, games });

test("Game-by-game curves include simultaneous results and preserve the source game", () => {
  const points = clubProgress(teams, results, "A");
  assert.deepEqual(
    points.map(({ position, points, gd, goals, against, clean }) => [
      position,
      points,
      gd,
      goals,
      against,
      clean,
    ]),
    [
      [2, 3, 1, 1, 0, 1],
      [2, 4, 1, 3, 2, 1],
    ],
  );
  assert.equal(points[1].game, games[2]);
  assert.deepEqual(clubProgress(teams, results, "other"), []);
});
test("Opponent groups respect the selected venue, date and per-club limit", () => {
  const opponents = new Set(["A", "B"]);
  assert.deepEqual(
    leagueRankings(teams, results, {
      opponents,
      venue: 2,
      through: days[0],
    }).map((r) => r.team.id),
    ["A"],
  );
  assert.deepEqual(
    leagueRankings(teams, results, { opponents, limit: 1 }).map((r) => [
      r.team.id,
      r.matches[0],
    ]),
    [
      ["A", games[0]],
      ["C", games[2]],
      ["B", games[0]],
      ["D", games[3]],
    ],
  );
});
test("League rates count fixtures once and distinguish draws from tight wins", () => {
  assert.equal(leagueBalance([]), null);
  assert.deepEqual(leagueBalance(results), {
    count: 4,
    goals: 2.25,
    narrow: 0.5,
    draws: 0.25,
    homeWins: 0.25,
    awayWins: 0.5,
  });
});
test("Records keep evidence for the most recent equal streak and all equal margins", () => {
  const matches = [
    game("A", "B", 3, 0),
    game("C", "A", 0, 1),
    game("D", "A", 4, 1),
    game("A", "E", 3, 0),
    game("F", "A", 1, 2),
    game("A", "G", 0, 0),
  ];
  const rows = [{ team: teams[0], matches }];
  const evidence = (metric) => leagueRecords(rows, metric)[0].matches;
  assert.deepEqual(evidence("win"), [matches[0], matches[3]]);
  assert.deepEqual(evidence("loss"), [matches[2]]);
  assert.deepEqual(evidence("wins"), matches.slice(3, 5));
  assert.deepEqual(evidence("clean"), matches.slice(0, 2));
  assert.deepEqual(evidence("unbeaten"), matches.slice(3));
  assert.deepEqual(leagueRecords(rows, "gain"), []);
});
test("Form movements require ten games and compare adjacent non-overlapping windows", () => {
  const matches = Array.from({ length: 11 }, (_, i) =>
    game("A", "B", i === 0 ? 8 : i < 6 ? 0 : 2, 1),
  );
  const rows = teams.slice(0, 2).map((team) => ({ team, matches }));
  assert.deepEqual(
    leagueRecords(rows, "gain").map((r) => [
      r.team.id,
      r.before,
      r.after,
      r.value,
    ]),
    [
      ["A", 0, 15, 15],
      ["B", 15, 0, -15],
    ],
  );
  assert.equal(leagueRecords(rows, "drop")[0].team.id, "B");
});
test("Race uses official points, handles ties and rounds impossible one-point drops up to a win", () => {
  const table = teams.map((team, i) => ({
    ...team,
    stats: [i + 1, 5, 0, 0, 0, 0, 0, 0, [12, 10, 6, 3][i]],
  }));
  const [a, b, c, d] = raceBounds(table, 1);
  assert.deepEqual(
    [a.points, a.maximum, a.left, a.best, a.worst, a.needed],
    [12, 15, 1, 1, 2, 3],
  );
  assert.equal(b.needed, null);
  assert.equal(c.best, 3);
  assert.equal(d.best, 3);
  assert.equal(raceBounds(table, 2)[0].needed, 0);
  assert.equal(raceBounds(table, 3)[2].needed, 1);
  assert.deepEqual(raceBounds(table, 4), []);
  assert.deepEqual(raceBounds(teams, 1), []);
});
test("Current snapshot curves end exactly at the full Insights table", () => {
  const { results } = leagueResults(feed);
  const ranked = leagueRankings(feed.table, results);
  if (!ranked.length) return;
  const { team, points, gd } = ranked[0];
  const last = clubProgress(feed.table, results, team.id).at(-1);
  assert.deepEqual([last.points, last.position, last.gd], [points, 1, gd]);
});
