import test from "node:test";
import assert from "node:assert/strict";
import {
  backup,
  parseBackup,
  changesFor,
  sections,
  maxBytes,
} from "../src/utils/backup.mjs";
import { gameKey } from "../src/utils/matchday.mjs";
import {
  markSelection,
  storyLibrary,
  readHistory,
} from "../src/utils/feedLibrary.mjs";
import { itinerary, turnarounds, recap } from "../src/pages/planner/brief.mjs";
import { layout, favourites } from "../src/pages/home/dashboard.mjs";
import { migrate } from "../src/data/migrate.mjs";

const item = {
  id: "eng.1:2026:1-2:0",
  homeId: "1",
  awayId: "2",
  home: "First",
  away: "Second",
  code: "eng.1",
  season: 2026,
  date: "2026-11-22T10:00Z",
};
const article = {
  headline: "Headline",
  category: "News",
  published: item.date,
  url: "https://www.espn.com/soccer/story/1",
  folder: "Football",
};
const data = {
  preferences: { language: "de", contrast: true },
  trackedClubs: ["1"],
  primaryClub: "1",
  favouriteCompetitions: ["eng.1"],
  dashboard: ["week", "day"],
  trackedPlayers: [{ name: "Name", id: "2", teamId: "1", team: "First" }],
  starredFixtures: [item],
  predictions: [{ ...item, pickHome: 1, pickAway: 2, confidence: 2 }],
  feedLibrary: { saved: [article], read: [article.url] },
  "sim.2026.eng.1": { 12: "A" },
  "scenarios.2026.eng.1": [{ name: "Draw", outcomes: { 12: "D" } }],
  analytics: { firstVisit: 22 },
  snapshot0: {},
  directory: {},
  future: "retained",
};

test("seven portable groups round trip independently without exporting the cache, analytics or unknown fields", () => {
  const selected = Object.keys(sections);
  const text = backup(data, selected);
  assert.doesNotMatch(text, /directory|snapshot|analytics|future/);
  const { groups } = parseBackup(text);
  const next = changesFor(data, selected, groups);
  for (const key of Object.keys(data).slice(0, -4))
    assert.deepEqual(next[key], data[key], key);
  assert.deepEqual(changesFor(data, ["news"]), {
    feedLibrary: { read: [], saved: [] },
  });
  assert.deepEqual(changesFor(data, ["simulations"]), {
    "sim.2026.eng.1": undefined,
    "scenarios.2026.eng.1": undefined,
  });
  assert.deepEqual(
    Object.keys(parseBackup(backup(data, ["learning"])).groups),
    ["learning"],
  );
});
test("invalid or mixed backups fail as a whole, older predictions retain their score", () => {
  for (const fn of [
    (g) => (g.news.feedLibrary.saved[0].url = "javascript:x"),
    (g) => (g.settings.preferences.dense = 3),
    (g) => (g.settings.dashboard = ["invalid"]),
    (g) => g.following.trackedClubs.push("xyz"),
    (g) => (g.predictions.predictions[0].confidence = 5),
    (g) => g.predictions.predictions.push(...data.predictions),
    (g) => (g.fixtures.reminders.x = { at: 1e30, title: "x" }),
    (g) => (g.settings.snapshot0 = {}),
    (g) => (g.unknown = {}),
    (g) => (g.simulations["sim.2026.eng.1"]["12"] = "Z"),
  ]) {
    const file = JSON.parse(backup(data, Object.keys(sections)));
    fn(file.groups);
    assert.throws(() => parseBackup(JSON.stringify(file)));
  }
  for (const bad of ["{", "null", "{}", " ".repeat(maxBytes + 1)])
    assert.throws(() => parseBackup(bad));
  const [pick] = migrate({
    predictions: [{ ...data.predictions[0], confidence: 9 }],
  }).predictions;
  assert.equal(pick.confidence, undefined);
  assert.equal(pick.pickAway, 2);
  assert.deepEqual(favourites(["eng.1", "invalid", "eng.1"]), ["eng.1"]);
  assert.deepEqual(layout(["day", "pinned", "week", "links"]), [
    "day",
    "week",
    "links",
  ]);
  assert.deepEqual(layout(["__proto__"]), ["day", "week", "links"]);
});
test("read history recovers bookmarked metadata, preserves selection order and skips missing stories", () => {
  const other = { ...article, url: article.url + "2" };
  const library = markSelection(
    storyLibrary({ saved: [article], read: [article.url + "9"] }),
    [other, article, article],
  );
  assert.deepEqual(readHistory(library, [other]), [other, article]);
  assert.equal(
    storyLibrary({ saved: [{ ...article, folder: 42 }] }).saved[0].folder,
    undefined,
  );
});
const now = Date.parse(item.date);
const kickoff = (h) => new Date(now + h * 3600000).toISOString();
const game = (h, end) => ({
  state: "scheduled",
  date: kickoff(h),
  endDate: end ? kickoff(end) : null,
  teams: [
    { id: "1", score: "2" },
    { id: "2", score: "1" },
  ],
});
test("maximum viewing itinerary handles a must-see game, fixed breaks, provider end times and uncertain games", () => {
  const a = game(1),
    b = game(2),
    c = game(3),
    d = game(5, 6),
    e = game(6);
  const games = [
    b,
    c,
    a,
    d,
    e,
    game(0),
    { ...game(10), timeTBD: true },
    { ...game(12), state: "postponed" },
  ];
  assert.deepEqual(itinerary(games, now, null, 0), [a, c, d, e]);
  assert.deepEqual(itinerary(games, now, gameKey(b), 0), [b, d, e]);
  assert.deepEqual(itinerary(games, now, gameKey(b), 30), [b, d]);
  assert.deepEqual(itinerary(games, now, null, 15), [a, d]);
});
test("recaps ignore unfinished and missing scores, turnarounds compare known kickoffs up to 72 hours", () => {
  const a = { ...game(1), done: true, state: "final" },
    b = game(73),
    c = game(146);
  assert.deepEqual(recap([a, b, { ...a, teams: [{}, {}] }]), {
    goals: 3,
    games: 1,
    home: 1,
    draw: 0,
    away: 0,
    max: 3,
    high: [a],
  });
  const rows = turnarounds([a, { ...game(50), timeTBD: true }, b, c], [b, c]);
  assert.deepEqual(
    rows.map((r) => r.hours),
    [72, 72],
  );
  assert.equal(rows[0].previous, a);
});
test("a failed durable restore leaves the active record and subscribers untouched", async () => {
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = {
    getItem: () => JSON.stringify(data),
    setItem() {
      throw Error("quota");
    },
  };
  const { snapshot, persist, subscribe } =
    await import("../src/utils/storage.js?restore");
  let calls = 0;
  const off = subscribe(() => calls++);
  const before = snapshot();
  assert.equal(persist({ trackedClubs: [] }, true), false);
  assert.equal(snapshot(), before);
  assert.equal(calls, 0);
  globalThis.localStorage.setItem = () => {};
  assert.equal(persist({ trackedClubs: [] }, true), true);
  assert.equal(calls, 1);
  off();
});
