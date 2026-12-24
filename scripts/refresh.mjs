import { codes, refresh } from "./espn.mjs";
import { runRefresh } from "./update-snapshots.mjs";
export { codes, get, read, refresh } from "./espn.mjs";
export { refreshPlayers } from "./players.mjs";

if (process.argv.includes("--seed")) {
  for (const code of codes) await refresh(code, true);
}
if (process.argv.includes("--update")) {
  const report = await runRefresh();
  if (report.failures.length && !process.argv.includes("--allow-partial"))
    process.exitCode = 1;
}
