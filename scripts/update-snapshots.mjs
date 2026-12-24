import fs from "node:fs";
import path from "node:path";
import { codes, leagues } from "../src/data/competitions.mjs";
import { normalize } from "../src/data/normalize.mjs";
import { pack, unpack } from "../src/data/pack.mjs";
import { get, refresh } from "./espn.mjs";
import { refreshPlayers } from "./players.mjs";
import { atomicJSON, validateSnapshot } from "./snapshot-io.mjs";

// Stage before writing: never expose mixed current-season years on rollover.
export async function runRefresh({
  root = ".",
  environment = process.env,
  targets = codes,
  now = new Date(),
  load = (code, year) => refresh(code, false, false, year),
  loadArchive = async (code, year) =>
    normalize(
      code,
      year,
      ...(await Promise.all([
        get(code, year, year),
        get(code, year + 1, year),
        leagues.includes(codes.indexOf(code)) ? get(code, 0, year) : null,
      ])),
      true,
    ),
  players = () =>
    refreshPlayers(
      leagues.map((i) => codes[i]),
      { root },
    ),
} = {}) {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file)));
  const old = new Map(
    targets.map((code) => [code, read(`snapshots/${code}.json`)]),
  );
  const years = new Set([...old.values()].map((feed) => feed.year));
  if (years.size !== 1)
    throw Error(
      "Mixed baseline seasons; restore consistent snapshots before updating",
    );
  const previousYear = [...years][0];
  const year = now.getFullYear() - Number(now.getMonth() < 6);
  if (year < previousYear)
    throw Error("Clock is older than the committed season");
  for (const [code, feed] of old) validateSnapshot(feed, code, previousYear);
  const staged = new Map();
  const results = [];
  for (const code of targets) {
    try {
      if (year !== previousYear) {
        // Backfill every intervening season after prolonged inactivity. Existing archives are immutable.
        for (let y = previousYear; y < year; y++) {
          const file = `public/archive/${y}/${code}.json`;
          if (fs.existsSync(path.join(root, file))) {
            validateSnapshot(unpack(read(file)), code, y, undefined, true);
          } else {
            const archive = validateSnapshot(
              await loadArchive(code, y),
              code,
              y,
              y === previousYear ? old.get(code) : undefined,
              true,
            );
            staged.set(file, pack(archive));
          }
        }
      }
      const feed = validateSnapshot(
        await load(code, year),
        code,
        year,
        old.get(code),
      );
      staged.set(`snapshots/${code}.json`, feed);
      results.push({
        code,
        kind: "competition",
        ok: true,
        games: feed.games.length,
      });
      console.log(
        `Validated ${code}: season ${year}, ${feed.games.length} games`,
      );
    } catch (error) {
      console.warn(`Keeping cached ${code}: ${error.message}`);
      results.push({
        code,
        kind: "competition",
        ok: false,
        error: error.message,
      });
    }
  }
  const rolloverBlocked = year !== previousYear && results.some((r) => !r.ok);
  if (!rolloverBlocked)
    for (const [file, value] of staged)
      atomicJSON(path.join(root, file), value);
  else
    console.warn(
      "Season rollover blocked; all current snapshots and archives preserved",
    );
  if (!rolloverBlocked) results.push(...(await players()));
  let previousStatus = {};
  try {
    previousStatus = read("public/snapshot-status.json");
  } catch {
    /* First automated run. */
  }
  const failures = results.filter((r) => !r.ok);
  const report = {
    schemaVersion: 1,
    lastAttempt: now.toISOString(),
    lastSuccessfulUpdate: failures.length
      ? (previousStatus.lastSuccessfulUpdate ?? null)
      : now.toISOString(),
    season: rolloverBlocked ? previousYear : year,
    rolloverBlocked,
    results,
    failures,
  };
  atomicJSON(path.join(root, "public/snapshot-status.json"), {
    schemaVersion: report.schemaVersion,
    lastAttempt: report.lastAttempt,
    lastSuccessfulUpdate: report.lastSuccessfulUpdate,
    season: report.season,
    rolloverBlocked,
    failureCount: failures.length,
  });
  fs.mkdirSync(path.join(root, "test-results"), { recursive: true });
  atomicJSON(path.join(root, "test-results/snapshot-update.json"), report);
  const summary =
    `## Snapshot update\n\nSeason: ${report.season}. ${failures.length} failed feed(s). Rollover blocked: ${rolloverBlocked}.\n\n` +
    results
      .map(
        (r) =>
          `- ${r.ok ? "OK" : "FAILED (cached data retained)"}: ${r.kind} ${r.code}${r.error ? ": " + r.error : ""}`,
      )
      .join("\n") +
    "\n";
  console.log(summary);
  if (environment.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(environment.GITHUB_STEP_SUMMARY, summary);
  if (environment.GITHUB_OUTPUT)
    fs.appendFileSync(
      environment.GITHUB_OUTPUT,
      `degraded=${failures.length > 0}\n`,
    );
  return report;
}
