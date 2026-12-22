import { playerRecords } from "../src/utils/players.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { migrate, schemaVersion } from "../src/data/migrate.mjs";
import { Page } from "../src/data/routes.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const legacy = {
  trackedClubs: ["359", "132"],
  primaryClub: "132",
  preferences: {
    pageSize: 5,
    home: Page.myClubs,
    design: "Frosted",
    autoRefresh: false,
    hour12: false,
    startLeague: 0,
    name: "Alex",
  },
  theme: 2,
  reminders: { derby: { title: "Kickoff", at: feed.updated + 86400000 } },
  onboarded: true,
  snapshot0: feed,
  "view.league": 0,
};

test("Learn progress is validated", () => {
  assert.deepEqual(
    migrate({ learn: { done: ["table", "bogus"], size: 18 } }).learn,
    { done: ["table"], size: 18 },
  );
});

test("older saves keep club order, primary club, preferences, reminders and snapshots", () => {
  const next = migrate(legacy);
  const { pageSize, home, ...preferences } = legacy.preferences;
  delete preferences.name;
  assert.deepEqual(next, {
    ...legacy,
    preferences: { ...preferences, visibleRows: pageSize, startPage: home },
    schemaVersion,
  });
  assert.deepEqual(migrate(next), next);
  assert.equal(
    migrate({ preferences: { startPage: "last" } }).preferences.startPage,
    Page.home,
  );
});

test("invalid fields do not erase other settings", () => {
  for (const input of [null, [], 123, "bad"])
    assert.deepEqual(migrate(input), migrate({}));
  const next = migrate({
    ...legacy,
    snapshot0: { ...feed, games: [{ teams: [null] }] },
    reminders: { ...legacy.reminders, bad: null },
    preferences: { name: [], visibleRows: 42, hour12: true, startPage: 100 },
    trackedClubs: [359, "359", null, {}, 132],
  });
  assert.equal(next.snapshot0, undefined);
  assert.deepEqual(next.trackedClubs, legacy.trackedClubs);
  assert.deepEqual(next.reminders, legacy.reminders);
  assert.deepEqual(next.preferences, { hour12: true });
});

test("separate legacy keys survive a failed write and consolidate on retry", async () => {
  const store = {
    ludos: "{",
    "ludos.trackedClubs": JSON.stringify(legacy.trackedClubs),
    "ludos.primaryClub": JSON.stringify(legacy.primaryClub),
    "ludos.preferences": JSON.stringify(legacy.preferences),
    "ludos.reminders": JSON.stringify(legacy.reminders),
    "ludos.onboarded": "true",
    "ludos.view.league": "0",
    theme: "2",
    snapshot0: JSON.stringify(feed),
    getItem(key) {
      return this[key] ?? null;
    },
    setItem() {
      throw Error("quota");
    },
    removeItem(key) {
      delete this[key];
    },
  };
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = store;
  const { read } = await import("../src/utils/storage.js?quota");
  assert.deepEqual(read("trackedClubs"), legacy.trackedClubs);
  assert.ok(store["ludos.trackedClubs"]);
  store.setItem = (key, value) => {
    store[key] = value;
  };
  await import("../src/utils/storage.js?retry");
  assert.equal(store["ludos.trackedClubs"], undefined);
  const saved = JSON.parse(store.ludos);
  assert.deepEqual(saved, migrate(legacy));
});

test("fixture records validate independently and stars are capped", () => {
  const item = {
    id: "eng.1:2026:1-2:0",
    code: "eng.1",
    season: 2026,
    homeId: "1",
    awayId: "2",
    home: "Alpha",
    away: "Beta",
    date: "2026-11-01",
  };
  const pick = { ...item, pickHome: 0, pickAway: 20 };
  const valid = migrate({ predictions: [pick], starredFixtures: [item] });
  assert.deepEqual(valid.predictions, [pick]);
  assert.deepEqual(valid.starredFixtures, [item]);
  for (const invalid of [
    null,
    {},
    [null],
    [{ ...pick, date: "bad" }],
    [{ ...pick, id: "oops" }],
  ]) {
    assert.equal(
      migrate({ starredFixtures: invalid }).starredFixtures,
      undefined,
    );
    assert.equal(migrate({ predictions: invalid }).predictions, undefined);
  }
  assert.equal(
    migrate({ predictions: [{ ...pick, pickHome: 21 }] }).predictions,
    undefined,
  );
  assert.equal(
    migrate({
      starredFixtures: Array.from({ length: 51 }, (_, i) => ({
        ...item,
        id: "eng.1:2026:1-2:" + i,
      })),
    }).starredFixtures.length,
    50,
  );
});
test("tracked players are validated and limited independently", () => {
  const p = { id: "23", name: "Player", team: "Club", teamId: "2" };
  assert.deepEqual(migrate({ trackedPlayers: [p] }).trackedPlayers, [p]);
  for (const invalid of [
    null,
    {},
    [null],
    [{ ...p, id: "bad" }],
    [{ ...p, name: 3 }],
  ])
    assert.equal(
      migrate({ trackedPlayers: invalid }).trackedPlayers,
      undefined,
    );
  assert.equal(
    migrate({
      trackedPlayers: Array.from({ length: 22 }, (_, i) => ({
        ...p,
        id: String(i),
      })),
    }).trackedPlayers.length,
    20,
  );
});

test("saved players use exact IDs or a unique club and name match", () => {
  const saved = { id: "9", teamId: "3", name: "Sam" };
  const rows = [
    { ...saved, id: "5", goals: 0 },
    { ...saved, id: "5", goals: 2 },
  ];
  assert.deepEqual(playerRecords(rows, "9", saved), rows);
  assert.deepEqual(
    playerRecords([...rows, { ...saved, id: "6" }], "9", saved),
    [],
  );
  assert.deepEqual(playerRecords(rows, "9", { ...saved, teamId: "4" }), []);
  assert.deepEqual(playerRecords([...rows, saved], "9", saved), [saved]);
});
