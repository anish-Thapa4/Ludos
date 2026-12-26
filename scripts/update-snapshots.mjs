import fs from "node:fs";
import path from "node:path";
import { codes, leagues } from "../src/data/competitions.mjs";
import { seasonStart } from "../src/data/provider.mjs";
import { pack, unpack } from "../src/data/pack.mjs";
import { loadSeason } from "./espn.mjs";
import { refreshPlayers } from "./players.mjs";
import { atomicJSON, validateSnapshot } from "./snapshot-io.mjs";

// Stage before writing: never expose mixed current-season years on rollover.
export async function runRefresh({
  root = ".",
  environment = process.env,
  targets = codes,
  now = new Date(),
  load = (code, year) => loadSeason(code, year, { includeDetails: true }),
  loadArchive = (code, year) =>
    loadSeason(code, year, { archive: true, includeDetails: true }),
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
  const year = seasonStart(now);
  if (year < previousYear)
    throw Error("Clock is older than the committed season");
  for (const [code, feed] of old) validateSnapshot(feed, code, previousYear);
  const staged = new Map();
  const results = [];
  function stageDetails(feed, code) {
    const { matchDetails, ...snapshot } = feed;
    // Stage even an empty index: writing {} clears stale scorers from
    // a previous run instead of leaving them on the site forever.
    // matchDetails is undefined only for competitions that never
    // produce saved details, which have no file to clear.
    if (matchDetails)
      staged.set(`public/matches/${feed.year}/${code}.json`, matchDetails);
    return snapshot;
  }
  for (const code of targets) {
    try {
      for (
        let archivedYear = previousYear;
        archivedYear < year;
        archivedYear++
      ) {
        const file = `public/archive/${archivedYear}/${code}.json`;
        if (fs.existsSync(path.join(root, file))) {
          // Existing archives are immutable, but must still pass validation.
          validateSnapshot(
            unpack(read(file)),
            code,
            archivedYear,
            undefined,
            true,
          );
          continue;
        }
        const baseline =
          archivedYear === previousYear ? old.get(code) : undefined;
        const archive = await loadArchive(code, archivedYear);
        validateSnapshot(archive, code, archivedYear, baseline, true);
        staged.set(file, pack(stageDetails(archive, code)));
      }
      const feed = validateSnapshot(
        await load(code, year),
        code,
        year,
        old.get(code),
      );
      staged.set(`snapshots/${code}.json`, stageDetails(feed, code));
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
  return writeReport({
    root,
    environment,
    now,
    season: rolloverBlocked ? previousYear : year,
    rolloverBlocked,
    results,
  });
}

// Only a complete run advances lastSuccessfulUpdate. Keep detailed provider
// errors in the CI artifact and expose just a failure count on the public site.
function writeReport({
  root,
  environment,
  now,
  season,
  rolloverBlocked,
  results,
}) {
  let previousStatus = {};
  try {
    previousStatus = JSON.parse(
      fs.readFileSync(path.join(root, "public/snapshot-status.json")),
    );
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
    season,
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
