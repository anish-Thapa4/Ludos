// CLI only. CI tolerates a degraded feed after validation and reports it separately.
import { codes } from "../src/data/competitions.mjs";
import { refresh } from "./espn.mjs";
import { runRefresh } from "./update-snapshots.mjs";
if (process.argv.includes("--seed")) {
  for (const code of codes) await refresh(code, { seed: true });
}
if (process.argv.includes("--update")) {
  const report = await runRefresh();
  if (report.failures.length && !process.argv.includes("--allow-partial"))
    process.exitCode = 1;
}
