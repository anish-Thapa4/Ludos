// Count compressed assets once per initial route. A lazy sibling page must never enter that route.
import fs from "node:fs";
import { gzipSync } from "node:zlib";
const manifest = JSON.parse(fs.readFileSync("dist/.vite/manifest.json"));
const budgets = { js: 120000, css: 24000 };
for (const page of [
  "Home",
  "Leagues",
  "Cups",
  "Stats",
  "MyClubs",
  "Learn",
  "About",
  "Sources",
  "Feed",
  "Planner",
]) {
  const seen = new Set();
  const files = new Set();
  function collect(key) {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (key.startsWith("src/pages/") && key !== "src/pages/" + page + ".jsx")
      throw Error(page + " imports " + key);
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
    for (const child of chunk.imports ?? []) collect(child);
  }
  collect("index.html");
  collect("src/pages/" + page + ".jsx");
  const sizes = { js: 0, css: 0 };
  for (const file of files) {
    const ext = file.split(".").at(-1);
    sizes[ext] += gzipSync(fs.readFileSync("dist/" + file)).length;
  }
  console.log(page, sizes, "gzip bytes");
  for (const [type, max] of Object.entries(budgets)) {
    if (sizes[type] > max) {
      console.error(page, type, "exceeds", max);
      process.exitCode = 1;
    }
  }
}
