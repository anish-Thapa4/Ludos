import assert from "node:assert/strict";
import test from "node:test";
import {
  leagueRankings,
  leagueResults,
} from "../src/utils/season/leagueInsights.mjs";

const table = ["A", "B", "C", "D"].map((id, index) => ({
  id,
  name: id,
  stats: [index + 1, index === 3 ? 0 : 2],
}));
const match = (date, home, away, gf, ga) => ({
  date,
  done: true,
  teams: [
    { id: home, score: gf },
    { id: away, score: ga },
  ],
});
const games = [
  match("2026-01-04", "B", "A", "3", "2"),
  match("2026-01-02", "A", "B", 2, 0),
  match("2026-01-03", "A", "C", 0, 0),
];
const { results, days } = leagueResults({ table, games });

test("League insights keep only finished, scored regular-season fixtures", () => {
  const feed = leagueResults({
    table,
    games: [
      ...games,
      games[0],
      { ...match("2026-01-05", "C", "B", 7, 0), round: "relegation-playoff" },
      { ...match("2026-01-06", "D", "A", 1, 1), done: false },
      match("2026-01-07", "D", "B", null, 0),
      match("2026-01-08", "D", "X", 0, 0),
    ],
  });
  assert.equal(feed.incomplete, true);
  assert.deepEqual(feed.results, results);
  assert.deepEqual(
    results.map((item) => item.game),
    [games[1], games[2], games[0]],
  );
  assert.deepEqual(leagueRankings(table, []), []);
});

test("Date, venue and form limits combine per club in chronological order", () => {
  const [leader] = leagueRankings(table, results, { through: days[1] });
  assert.deepEqual(
    [leader.team.id, leader.points, leader.gd, leader.clean],
    ["A", 4, 2, 2],
  );
  const home = leagueRankings(table, results, { venue: 1, limit: 1 });
  assert.deepEqual(
    home.map((r) => [r.team.id, r.points]),
    [
      ["B", 3],
      ["A", 1],
    ],
  );
  const away = leagueRankings(table, results, { venue: 2, through: days[1] });
  assert.deepEqual(
    away.map((r) => [r.team.id, r.points]),
    [
      ["C", 1],
      ["B", 0],
    ],
  );
});

test("Rankings compare scoring, goals conceded, clean sheets and points per match", () => {
  function order(metric) {
    return leagueRankings(table, results, { metric }).map((r) => r.team.id);
  }
  assert.deepEqual(order("points"), ["A", "B", "C"]);
  assert.deepEqual(order("ppg"), ["B", "A", "C"]);
  assert.deepEqual(order("goals"), ["A", "B", "C"]);
  assert.deepEqual(order("against"), ["C", "A", "B"]);
  assert.deepEqual(order("clean"), ["A", "C", "B"]);
});
