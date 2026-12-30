import { rounds, bracketColumns } from "../src/utils/rounds.mjs";
import assert from "node:assert";

import { nextRound, stakes } from "../src/utils/season/standings.mjs";
import { seasonStory } from "../src/utils/season/story.mjs";
import { simulate } from "../src/utils/season/simulation.mjs";
import {
  fixtureMeta,
  resolveFixture,
  predictionLocked,
  predictionPoints,
} from "../src/utils/season/predictions.mjs";
const team = (id, name, rank, pts, zone = "") => ({
  id,
  name,
  zone,
  stats: [rank, 10, 0, 0, 0, 10, 10, 0, pts],
  form: [],
});
const table = [
  team("1", "Alpha", 1, 20, "Champions League"),
  team("2", "Beta", 2, 19, "Champions League"),
  team("3", "Gamma", 3, 10),
  team("4", "Delta", 4, 9),
];
const g = (d, h, a, done = false, hs = 0, as = 0) => ({
  date: d,
  done,
  state: done ? "final" : "scheduled",
  teams: [
    { id: h, score: hs },
    { id: a, score: as },
  ],
});
assert.equal(
  nextRound([
    g("2027-01-02", "1", "2"),
    g("2027-01-03", "3", "4"),
    g("2027-01-04", "1", "3"),
  ]).length,
  2,
);
assert.match(stakes(table, g("2027-01-02", "2", "3")), /could take Beta top/);
assert.equal(
  stakes(table, { ...g("2027-01-02", "2", "3"), state: "live" }),
  "",
);
const lead = (pts) =>
  stakes(
    [team("1", "Alpha", 1, pts), team("2", "Beta", 2, 19)],
    g("2027-01-02", "1", "2"),
  );
assert.doesNotMatch(lead(22), /whatever happens/);
assert.match(lead(23), /whatever happens/);
const story = seasonStory(
  table,
  [
    g("2026-08-01", "1", "2", true, 2, 0),
    g("2026-08-08", "3", "1", true, 0, 1),
    g("2026-08-15", "1", "4", true, 1, 1),
  ],
  "1",
);
assert.deepEqual(story.results, ["W", "W", "D"]);
const proj = simulate(table, [g("2027-01-02", "2", "3")], { 0: "H" });
assert.equal(proj[0].name, "Beta");
assert.equal(proj[0].pts, 22);
assert.equal(
  predictionPoints({ home: 2, away: 1 }, g("2026-08-01", "1", "2", true, 2, 1)),
  3,
);
assert.equal(
  predictionPoints({ home: 1, away: 0 }, g("2027-01-02", "1", "2")),
  null,
);
assert.deepEqual(bracketColumns(["Final"], false, false), ["Final"]);
assert.deepEqual(bracketColumns(["Semi-finals"], false, false), [
  "Semi-finals",
  "Final",
]);
assert.equal(bracketColumns([], true, true)[0], "Round of 16");
assert.equal(bracketColumns([], true, false)[0], "Knockout Round Playoffs");
assert.deepEqual(
  Object.keys(
    rounds({
      code: "eng.league_cup",
      games: [
        { round: "group-stage" },
        { round: "fourth-round" },
        { round: "finals" },
      ],
    }),
  ),
  ["Round of 16", "Final"],
);
console.log("season logic OK");

const first = g("2027-01-02", "1", "2"),
  second = g("2027-02-03", "1", "2");
const fixtures = { year: 2026, code: "eng.1", games: [second, first] };
const repeat = fixtureMeta(fixtures, second);
assert.equal(repeat.id, "eng.1:2026:1-2:1");
assert.equal(
  fixtureMeta(fixtures, { ...second, competition: "Premier League" }).id,
  repeat.id,
);
assert.equal(resolveFixture(fixtures, repeat), second);
assert.equal(fixtureMeta({ ...fixtures, file: "preview" }, first), undefined);
assert.equal(predictionLocked(first, Date.parse(first.date)), true);
assert.equal(predictionLocked(first, Date.parse(first.date) - 1), false);
assert.equal(
  predictionPoints({ home: 0, away: 1 }, g("2027-01-02", "1", "2", true, 1, 0)),
  0,
);
assert.equal(
  predictionPoints({ home: 0, away: 0 }, { done: true, teams: [{}, {}] }),
  null,
);
