import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  requestJSON,
  validateSnapshot,
  validatePlayers,
  atomicJSON,
} from "../scripts/snapshot-io.mjs";
import { runRefresh } from "../scripts/update-snapshots.mjs";
import { refreshPlayers } from "../scripts/players.mjs";
import { pack } from "../src/data/pack.mjs";

import {
  seasonStart,
  scoreboardUrl,
  standingsUrl,
  statisticsUrl,
  summaryUrl,
} from "../src/data/provider.mjs";

test("season boundary uses July in local time", () => {
  assert.equal(seasonStart(new Date(2026, 5, 30, 23, 59)), 2025);
  assert.equal(seasonStart(new Date(2026, 6, 1)), 2026);
});

test("provider URLs distinguish calendar years, live days and season standings", () => {
  const root = "https://site.api.espn.com/apis/";
  const league = "v2/sports/soccer/eng.1/";
  for (const dates of [2026, "20270103"]) {
    assert.equal(
      scoreboardUrl("eng.1", dates),
      root + "site/" + league + "scoreboard?dates=" + dates + "&limit=1000",
    );
  }
  assert.equal(
    standingsUrl("eng.1", 2026),
    root + league + "standings?season=2026",
  );
  assert.equal(statisticsUrl("eng.1"), root + "site/" + league + "statistics");
  assert.equal(
    summaryUrl("eng.1", "1/2"),
    root + "site/" + league + "summary?event=1%2F2",
  );
});

const codes = ["eng.1", "ger.1"];
const originals = Object.fromEntries(
  codes.map((c) => [c, JSON.parse(fs.readFileSync(`snapshots/${c}.json`))]),
);
const year = originals[codes[0]].year;
const now = new Date(`${year}-12-24T08:17:00Z`);
const clone = (value) => structuredClone(value);
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ludos-snapshots-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const code of codes)
    atomicJSON(path.join(root, `snapshots/${code}.json`), originals[code]);
  return root;
}
const read = (root, file) => fs.readFileSync(path.join(root, file), "utf8");
const options = (root) => ({
  root,
  environment: {},
  targets: codes,
  now,
  load: async (c) => clone(originals[c]),
  players: async () => [],
});

test("requests retry HTTP errors, malformed JSON and invalid payloads with bounded backoff", async () => {
  const waits = [];
  let calls = 0;
  const result = await requestJSON("https://example.test/feed", {
    fetcher: async (_, { signal }) => {
      assert(signal instanceof AbortSignal);
      calls++;
      if (calls === 1) return { ok: false, status: 503 };
      if (calls === 2)
        return {
          ok: true,
          json: async () => {
            throw SyntaxError("Invalid JSON");
          },
        };
      return { ok: true, json: async () => ({ events: [] }) };
    },
    sleep: async (ms) => waits.push(ms),
  });
  assert.deepEqual(result, { events: [] });
  assert.deepEqual(waits, [1000, 2000]);
  calls = 0;
  await assert.rejects(
    requestJSON("https://example.test/feed", {
      fetcher: async () => {
        calls++;
        return { ok: true, json: async () => ({}) };
      },
      validate: () => {
        throw Error("Invalid shape");
      },
      sleep: async () => {},
    }),
    /Invalid shape/,
  );
  assert.equal(calls, 3);
});

test("timeouts and network failures exhaust retries without hanging", async () => {
  let calls = 0;
  await assert.rejects(
    requestJSON("https://example.test/feed", {
      fetcher: async () => {
        calls++;
        throw new DOMException("Timed out", "TimeoutError");
      },
      sleep: async () => {},
    }),
    /Timed out/,
  );
  assert.equal(calls, 3);
});

test("all committed competition snapshots satisfy validation", () => {
  for (const file of fs.readdirSync("snapshots")) {
    const feed = JSON.parse(fs.readFileSync(`snapshots/${file}`));
    validateSnapshot(feed, file.slice(0, -5), feed.year);
  }
});

test("reject empty, duplicate, wrong-season, truncated or regressed feeds", () => {
  const original = originals["eng.1"];
  const check = (mutate) => {
    const value = clone(original);
    mutate(value);
    assert.throws(() => validateSnapshot(value, "eng.1", year, original));
  };
  check((d) => (d.games = []));
  check((d) => d.year++);
  check((d) => (d.games[1].eventId = d.games[0].eventId));
  check((d) => (d.games[0].date = "bad"));
  check((d) => (d.games[0].teams[0].name = ""));
  check((d) => (d.table[0].stats[0] = "NaN"));
  check((d) => (d.games = d.games.slice(0, 10)));
  check((d) => {
    const g = d.games.find((g) => g.done);
    g.done = false;
    g.state = "scheduled";
  });
});

test("partial updates preserve failed snapshot bytes and old success timestamp", async (t) => {
  const root = fixture(t);
  const before = read(root, "snapshots/ger.1.json");
  atomicJSON(path.join(root, "public/snapshot-status.json"), {
    lastSuccessfulUpdate: "2026-12-20T00:00:00.000Z",
  });
  const report = await runRefresh({
    ...options(root),
    load: async (c) => {
      if (c === "ger.1") throw Error("Provider offline");
      return { ...clone(originals[c]), updated: originals[c].updated + 1000 };
    },
  });
  assert.equal(report.failures.length, 1);
  assert.equal(report.lastSuccessfulUpdate, "2026-12-20T00:00:00.000Z");
  assert.equal(read(root, "snapshots/ger.1.json"), before);
  assert.notEqual(
    read(root, "snapshots/eng.1.json"),
    JSON.stringify(originals["eng.1"]),
  );
  assert(fs.existsSync(path.join(root, "test-results/snapshot-update.json")));
});

test("complete outage preserves every snapshot, records activity and never claims success", async (t) => {
  const root = fixture(t);
  const before = codes.map((c) => read(root, `snapshots/${c}.json`));
  const report = await runRefresh({
    ...options(root),
    load: async () => {
      throw Error("Offline");
    },
  });
  assert.equal(report.failures.length, 2);
  assert.equal(report.lastSuccessfulUpdate, null);
  assert.equal(report.lastAttempt, now.toISOString());
  assert.deepEqual(
    codes.map((c) => read(root, `snapshots/${c}.json`)),
    before,
  );
});

test("successful refresh advances success timestamp and never changes existing archives", async (t) => {
  const root = fixture(t);
  const archive = path.join(root, `public/archive/${year - 1}/eng.1.json`);
  atomicJSON(archive, { sentinel: "immutable history" });
  const before = fs.readFileSync(archive, "utf8");
  const report = await runRefresh(options(root));
  assert.equal(report.lastSuccessfulUpdate, now.toISOString());
  assert.equal(fs.readFileSync(archive, "utf8"), before);
});

function nextSeason(c) {
  return {
    ...clone(originals[c]),
    year: year + 1,
    season: `${year + 1}–${String(year + 2).slice(-2)}`,
  };
}
function completed(c) {
  const feed = clone(originals[c]);
  feed.games.forEach((g) => {
    g.done = true;
    g.state = "final";
    g.teams.forEach((t) => (t.score = "0"));
  });
  return feed;
}

test("one failed rollover blocks all promotions and archive writes", async (t) => {
  const root = fixture(t);
  const before = codes.map((c) => read(root, `snapshots/${c}.json`));
  const report = await runRefresh({
    ...options(root),
    now: new Date(`${year + 1}-08-01`),
    load: async (c) => {
      if (c === "ger.1") throw Error("New season missing");
      return nextSeason(c);
    },
    loadArchive: async (c) => completed(c),
    players: async () => {
      assert.fail("Players must not switch seasons");
    },
  });
  assert.equal(report.rolloverBlocked, true);
  assert.equal(report.lastSuccessfulUpdate, null);
  assert.deepEqual(
    codes.map((c) => read(root, `snapshots/${c}.json`)),
    before,
  );
  assert(!fs.existsSync(path.join(root, "public/archive")));
});

test("rollover archives completed seasons in the existing packed format without overwriting history", async (t) => {
  const root = fixture(t);
  const existing = path.join(root, `public/archive/${year}/eng.1.json`);
  atomicJSON(existing, pack(completed("eng.1")));
  const before = fs.readFileSync(existing, "utf8");
  const report = await runRefresh({
    ...options(root),
    now: new Date(`${year + 1}-08-01`),
    load: async (c) => nextSeason(c),
    loadArchive: async (c) => completed(c),
  });
  assert.equal(report.rolloverBlocked, false);
  assert.equal(report.failures.length, 0);
  assert.equal(fs.readFileSync(existing, "utf8"), before);
  assert(JSON.parse(read(root, `public/archive/${year}/ger.1.json`)).clubs);
  assert(
    codes.every(
      (c) => JSON.parse(read(root, `snapshots/${c}.json`)).year === year + 1,
    ),
  );
});

test("invalid players preserve cached statistics and report failures", async (t) => {
  const root = fixture(t);
  const file = path.join(root, "public/players/eng.1.json");
  atomicJSON(file, { updated: 1, players: [{ id: "saved" }] });
  const before = fs.readFileSync(file, "utf8");
  const results = await refreshPlayers(["eng.1"], {
    root,
    load: async () => ({ stats: [] }),
  });
  assert.equal(results[0].ok, false);
  assert.equal(fs.readFileSync(file, "utf8"), before);
  assert.throws(() =>
    validatePlayers([
      {
        id: "1",
        name: "A",
        teamId: "2",
        team: "B",
        apps: -1,
        goals: 0,
        assists: 0,
      },
    ]),
  );
});

test("malformed normalized data cannot replace a populated snapshot", async (t) => {
  const root = fixture(t);
  const before = codes.map((c) => read(root, `snapshots/${c}.json`));
  const report = await runRefresh({
    ...options(root),
    load: async (c) => ({ ...clone(originals[c]), games: [] }),
  });
  assert.equal(report.failures.length, 2);
  assert.deepEqual(
    codes.map((c) => read(root, `snapshots/${c}.json`)),
    before,
  );
});

test("player failures do not advance complete-success time and output degraded status", async (t) => {
  const root = fixture(t);
  const output = path.join(root, "github-output");
  const summary = path.join(root, "github-summary");
  const report = await runRefresh({
    ...options(root),
    environment: { GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
    players: async () => [
      { code: "eng.1", kind: "players", ok: false, error: "Empty statistics" },
    ],
  });
  assert.equal(report.lastSuccessfulUpdate, null);
  assert.equal(fs.readFileSync(output, "utf8"), "degraded=true\n");
  assert(
    fs
      .readFileSync(summary, "utf8")
      .includes("FAILED (cached data retained): players eng.1"),
  );
});

test("corrupt or mixed baselines stop before fetching or writing", async (t) => {
  const root = fixture(t);
  atomicJSON(path.join(root, "snapshots/ger.1.json"), nextSeason("ger.1"));
  await assert.rejects(
    runRefresh({
      ...options(root),
      load: async () => assert.fail("No requests"),
    }),
    /Mixed baseline/,
  );
  assert(!fs.existsSync(path.join(root, "public/snapshot-status.json")));
  fs.writeFileSync(path.join(root, "snapshots/ger.1.json"), "broken");
  await assert.rejects(runRefresh(options(root)), SyntaxError);
});

test("recovery clears failure status and emits a healthy CI output", async (t) => {
  const root = fixture(t);
  atomicJSON(path.join(root, "public/snapshot-status.json"), {
    lastSuccessfulUpdate: null,
    failures: [{ code: "eng.1" }],
  });
  const output = path.join(root, "github-output");
  const report = await runRefresh({
    ...options(root),
    environment: { GITHUB_OUTPUT: output },
  });
  assert.equal(report.lastSuccessfulUpdate, now.toISOString());
  assert.deepEqual(report.failures, []);
  assert.equal(fs.readFileSync(output, "utf8"), "degraded=false\n");
});
