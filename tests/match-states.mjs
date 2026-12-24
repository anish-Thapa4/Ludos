// Pure feed, kickoff and state checks run without Chrome or a built site.
import assert from "node:assert/strict";
import { matchState, normalize, withState } from "../src/data/normalize.mjs";
import {
  matchLabel,
  inWindow,
  scored,
  activeFeeds,
  freshness,
  countdown,
  kickoff,
  nextGame,
  nextMatchday,
  scheduleFor,
} from "../src/utils/matchday.mjs";
import feed from "../snapshots/ger.1.json" with { type: "json" };

const now = feed.updated;
// Exercise the old format even when the daily refresh already supplies state.
const game = {
  date: new Date(now + 3600000).toISOString(),
  round: "league",
  done: false,
  teams: feed.games[0].teams,
};
const postponed = { ...game, status: "Postponed", timeTBD: true };
assert.equal(kickoff(postponed, false), "Postponed");
assert.equal(countdown(postponed, now), "");
assert.equal(kickoff({ ...game, timeTBD: true }, true), "TBD");
assert.equal(nextGame([postponed, game], now), game);
assert.equal(
  scheduleFor(
    [{ games: [game, game] }],
    game.teams.map((t) => t.id),
  ).length,
  1,
);
assert.deepEqual(nextMatchday([], now), []);
assert.deepEqual(nextMatchday([game], now), [game]);

for (const [type, state, detail] of [
  [{ name: "STATUS_SCHEDULED", state: "pre" }, "scheduled"],
  [
    { name: "STATUS_IN_PROGRESS", state: "in", shortDetail: "23'" },
    "live",
    "23'",
  ],
  [{ name: "STATUS_HALFTIME", state: "in" }, "live", "HT"],
  [
    { name: "STATUS_SECOND_HALF", state: "in", shortDetail: "67'" },
    "live",
    "67'",
  ],
  [{ name: "STATUS_FULL_TIME", completed: true }, "final"],
  [
    { name: "STATUS_FINAL_PEN", completed: true, detail: "After penalties" },
    "final",
    "pens",
  ],
  [{ name: "STATUS_FINAL_PEN", completed: true }, "final", "pens"],
  [{ name: "STATUS_FINAL_AET", completed: true }, "final", "AET"],
  [{ name: "STATUS_POSTPONED" }, "postponed"],
  [{ name: "STATUS_SUSPENDED", state: "in" }, "suspended"],
  [{ name: "STATUS_CANCELED" }, "cancelled"],
]) {
  const result = matchState({ type });
  assert.equal(result.state, state);
  assert.equal(result.detail, detail);
  assert.equal(withState(result).done, state === "final");
}
assert.equal(withState(postponed).state, "postponed");
assert.equal(withState({ ...game, done: true }).state, "final");
assert.equal(
  matchState({ type: { state: "in" }, displayClock: "69'" }).detail,
  "69'",
);
const at = Date.parse(game.date);
assert.equal(
  matchLabel(game, false, at + 1),
  kickoff(game, false) + " · Score updating…",
);
assert.equal(countdown(game, at + 1), "Score updating…");
assert.equal(matchLabel({ ...game, state: "live", detail: "HT" }), "LIVE · HT");
assert.equal(inWindow(game, at - 900001), false);
assert.equal(inWindow(game, at + 10800001), false);
for (const state of ["live", "suspended"]) {
  const late = {
    ...game,
    state,
    ...(state === "suspended" ? { status: "Suspended", timeTBD: true } : {}),
  };
  assert(inWindow(late, at + 4 * 3600000));
  assert(!inWindow(late, at + 6 * 3600000 + 1));
  assert(scored(late));
}
const mock = [
  { games: [game], updated: at - 120000 },
  { games: [postponed], updated: at },
];
assert.deepEqual(activeFeeds(mock, [], at), [0]);
assert(freshness(mock, [0], at, [0]).stale);
const event = {
  date: "2026-05-17T19:00Z",
  season: { year: 2025, slug: "league" },
  status: { type: { name: "STATUS_ABANDONED" } },
  competitions: [
    { competitors: game.teams.map((t) => ({ team: t, score: "0" })) },
  ],
};
const historic = normalize(
  "fra.1",
  2025,
  {
    events: [
      event,
      { ...event, status: { type: { name: "STATUS_CANCELLED" } } },
    ],
  },
  { events: [] },
  {
    children: [
      {
        standings: {
          entries: [{ team: { ...game.teams[0], logos: [{}] }, stats: [] }],
        },
      },
    ],
  },
  true,
);
assert.equal(historic.games.length, 1);
assert.equal(historic.games[0].state, "final");

// A live update can cancel one fixture without losing tomorrow's matches.
const tomorrow = { ...historic.games[0], date: "2026-05-18T19:00Z" };
const cancelled = { ...event, status: { type: { name: "STATUS_CANCELLED" } } };
const merged = normalize(
  "eng.fa",
  2025,
  { events: [cancelled] },
  { events: [] },
  null,
  false,
  [historic.games[0], tomorrow],
);
assert.deepEqual(merged.games, [tomorrow]);
assert.throws(
  () =>
    normalize("eng.fa", 2025, { events: [] }, { events: [] }, null, false, [
      tomorrow,
    ]),
  /No matchday update/,
);
