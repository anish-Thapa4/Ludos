import assert from "node:assert/strict";
import test from "node:test";
import { validPlayers } from "../src/data/playerFeeds.mjs";
import {
  clubShares,
  combinePlayers,
  rankedPlayers,
  similarPlayers,
  perApp,
  playerQuiz,
} from "../src/utils/playerAnalysis.mjs";

const one = {
  id: "1",
  teamId: "2",
  name: "One",
  team: "City",
  goals: 3,
  assists: 1,
  apps: 5,
  goalsRank: 3,
};
const two = {
  ...one,
  id: "2",
  name: "Two",
  goals: 2,
  assists: 2,
  apps: 4,
  goalsRank: 4,
};
const three = {
  ...one,
  id: "3",
  name: "Three",
  goals: 0,
  assists: 1,
  apps: 1,
  teamId: "3",
  goalsRank: undefined,
};
const none = {
  ...one,
  id: "4",
  name: "Four",
  apps: 0,
  goals: 0,
  assists: 0,
  goalsRank: undefined,
};

test("combined players use weighted rates, preserve raw rows and exclude zero denominators", () => {
  const more = { ...one, apps: 3, goals: 1, assists: 1 };
  const totals = combinePlayers([one, two, more, none]);
  assert.equal(totals.length, 3);
  assert.equal(perApp(totals[0]), 0.75);
  assert.equal(perApp(none), null);
  assert.equal(one.goals, 3);
  assert.deepEqual(
    rankedPlayers(totals, "G+A per game").map((p) => p.id),
    ["2", "1"],
  );
  assert.deepEqual(
    rankedPlayers(totals, "G+A per game", 5).map((p) => p.id),
    ["1"],
  );
});
test("provider ranks survive filtering and computed tables use joint places", () => {
  const rows = [two, one, three];
  assert.deepEqual(
    rankedPlayers(rows, "Goals", 5).map((p) => p.rank),
    [3],
  );
  assert.deepEqual(
    rankedPlayers(rows, "Goals + assists").map((p) => p.rank),
    [1, 1, 3],
  );
  assert.deepEqual(
    rankedPlayers(rows, "Goals", 0, true).map((p) => p.rank),
    [1, 2, 3],
  );
});
test("club shares use only the requested club and handle no goals", () => {
  const rows = [one, two, three, none];
  assert.deepEqual(
    clubShares(rows, "2", "Goals").map((p) => p.share),
    [0.6, 0.4, 0],
  );
  assert.equal(clubShares(rows, "3", "Goals")[0].share, null);
});
test("recommendations compare scoring and assisting separately with at least three games", () => {
  const match = { ...one, id: "5", goals: 6, assists: 2, apps: 10 };
  const other = { ...one, id: "6", goals: 1, assists: 3 };
  const totals = [one, two, three, none, other, match];
  assert.deepEqual(
    similarPlayers(one, totals).map((p) => p.id),
    ["5", "2", "6"],
  );
  assert.deepEqual(similarPlayers(three, totals), []);
});
test("quiz distractors have distinct names and clubs and each clue has one answer", () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    ...one,
    id: String(i),
    name: "Name " + i,
    teamId: String(i % 5),
  }));
  const quiz = playerQuiz(rows);
  assert.equal(quiz.length, 5);
  assert.equal(new Set(quiz.map((q) => q.player.id)).size, 5);
  for (const { player, choices } of quiz) {
    assert.equal(new Set(choices.map((c) => c.name)).size, 4);
    assert.equal(new Set(choices.map((c) => c.teamId)).size, 4);
    assert(choices.includes(player));
  }
  assert.deepEqual(playerQuiz([one, two, three]), []);
});
test("player snapshot validation rejects duplicate identities and invalid statistics", () => {
  assert(validPlayers([one, two, three, none]));
  for (const rows of [
    [null],
    [one, one],
    [{ ...one, goals: "3" }],
    [{ ...one, id: "../" }],
    [{ ...two, assistsRank: -1 }],
    [],
    null,
  ])
    assert(!validPlayers(rows));
});
