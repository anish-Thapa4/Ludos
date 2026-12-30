// Pure checks for game-detail extraction and two-leg pairing; no
// Chrome, network or built site needed.
import {
  completed,
  recordFor,
  percentage,
} from "../src/utils/season/matchStats.mjs";
import assert from "node:assert/strict";
import {
  detailsIndex,
  fixtureKey,
  matchDetails,
} from "../src/data/matchDetails.mjs";
import { twoLegTies } from "../src/utils/rounds.mjs";

const teams = [
  {
    team: { id: "1" },
    statistics: [
      { name: "possessionPct", displayValue: "0.0" },
      { name: "totalShots", displayValue: "9" },
      { name: "ignoredStat", displayValue: "x" },
    ],
  },
  {
    team: { id: "2" },
    statistics: [{ name: "possessionPct", displayValue: "0.0" }],
  },
];
const events = [
  {
    scoringPlay: true,
    team: { id: "1" },
    clock: { displayValue: "10'" },
    athletesInvolved: [{ displayName: "Scorer One" }],
    type: { text: "Goal" },
  },
  {
    scoringPlay: true,
    shootout: true,
    team: { id: "1" },
    clock: { displayValue: "120'" },
    athletesInvolved: [{ displayName: "Shootout Taker" }],
  },
  // Second yellow: ESPN sends both cards for one dismissal.
  {
    yellowCard: true,
    team: { id: "2" },
    clock: { displayValue: "70'" },
    participants: [{ athlete: { displayName: "Sent Off" } }],
    type: { type: "yellow-card" },
  },
  {
    redCard: true,
    team: { id: "2" },
    clock: { displayValue: "70'" },
    athlete: { displayName: "Sent Off" },
    type: { type: "red-card" },
  },
  // Exact duplicate card entries collapse to one.
  {
    yellowCard: true,
    team: { id: "1" },
    clock: { displayValue: "30'" },
    player: { displayName: "Booked" },
    type: { type: "yellow-card" },
  },
  {
    yellowCard: true,
    team: { id: "1" },
    clock: { displayValue: "30'" },
    player: { displayName: "Booked" },
    type: { type: "yellow-card" },
  },
];
const details = matchDetails(events, teams);
const substitution = matchDetails(
  [
    {
      type: { type: "substitution" },
      team: { id: "363" },
      clock: { displayValue: "62'" },
      participants: [
        { athlete: { id: "296395", displayName: "Cole Palmer" } },
        { athlete: { id: "308947", displayName: "Malo Gusto" } },
      ],
    },
  ],
  [],
);
assert.equal(substitution.substitutions[0].name, "Cole Palmer");
assert.equal(substitution.substitutions[0].off, "Malo Gusto");
assert.equal(details.goals.length, 1, "shootout goals are excluded");
assert.equal(details.goals[0].name, "Scorer One");
assert.deepEqual(
  details.cards.map((card) => [card.name, card.kind]),
  [
    ["Sent Off", "Red card"],
    ["Booked", "Yellow card"],
  ],
  "second-yellow and duplicate cards collapse",
);
assert.equal(
  details.stats["1"].possessionPct,
  undefined,
  "0.0/0.0 possession is dropped, not shown as 0%–0%",
);
assert.equal(details.stats["1"].totalShots, "9");
assert.equal(details.stats["1"].ignoredStat, undefined);

// Saved index: scorers that disagree with the score are dropped, but
// the record (stats/cards/eventId) is still kept.
const game = {
  date: "2026-01-10T15:00:00Z",
  done: true,
  eventId: "99",
  teams: [
    { id: "1", score: 2 },
    { id: "2", score: 0 },
  ],
};
const reverse = {
  ...game,
  date: "2025-09-11T14:00:00Z",
  teams: [
    { id: "2", score: "3" },
    { id: "1", score: "1" },
  ],
};
const meetings = completed(
  [
    game,
    reverse,
    { ...game, done: false },
    { ...game, teams: [game.teams[0], { id: "2", score: "" }] },
    { ...game, teams: [game.teams[0], { id: "3", score: 0 }] },
  ],
  ["1", "2"],
);
assert.deepEqual(meetings, [game, reverse]);
assert.deepEqual(completed(meetings, ["1", "2"], game.date), [reverse]);
assert.deepEqual(completed(meetings, ["1", "2"], reverse.date), []);
assert.deepEqual(recordFor(meetings, "1"), {
  wins: 1,
  goals: 3,
  against: 3,
  clean: 1,
  rate: "1.50",
  winRate: 50,
});
assert.equal(recordFor([], "2"), null);
const shootout = {
  teams: [
    { id: "1", score: 1, pens: "4" },
    { id: "2", score: 1, pens: "5" },
  ],
};
assert.equal(recordFor([shootout], "2").wins, 1);
assert.equal(recordFor([shootout], "2").goals, 1);
assert.equal(percentage(0, 6), 0);
assert.equal(percentage("2", "3"), 67);
for (const values of [
  [0, 0],
  [null, 1],
  [2, 1],
  ["", 2],
  [3, undefined],
])
  assert.equal(percentage(...values), null);
const index = detailsIndex(
  [game],
  [
    {
      id: "99",
      date: game.date,
      competitions: [
        {
          competitors: teams,
          details: events,
          venue: { fullName: "Test Arena" },
        },
      ],
    },
  ],
);
const record = index[fixtureKey(game)];
assert.ok(record, "record kept for a finished, matched game");
assert.equal(record.goals, undefined, "incomplete scorer list dropped");
assert.equal(record.venue, "Test Arena");
assert.equal(record.cards.length, 2);

// Two-leg pairing: reversed home/away still pairs, a lone second leg
// lands in the second slot, and a third meeting is not dropped.
const leg = (date, home, away, note) => ({
  date,
  note,
  teams: [{ id: home }, { id: away }],
});
assert.deepEqual(
  twoLegTies([
    leg("2026-02-18", "2", "1", "2nd leg"),
    leg("2026-02-11", "1", "2", "1st leg"),
  ]).map((tie) => tie.map((g) => g?.date)),
  [["2026-02-11", "2026-02-18"]],
);
assert.deepEqual(
  twoLegTies([leg("2026-02-18", "2", "1", "2nd leg")]).map((tie) =>
    tie.map((g) => g?.date ?? null),
  ),
  [[null, "2026-02-18"]],
);
assert.equal(
  twoLegTies([
    leg("2026-02-11", "1", "2"),
    leg("2026-02-18", "2", "1"),
    leg("2026-02-25", "1", "2"),
  ]).length,
  2,
  "third meeting gets its own card",
);

console.log("game-details tests passed");
