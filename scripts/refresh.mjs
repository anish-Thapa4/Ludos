import { refreshPlayers } from "./players.mjs";
import { leagues } from "../src/data/competitions.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import { codes, normalize } from "../src/data/normalize.mjs";
export { codes };
export async function get(code, year, season) {
  const url =
    "https://site.api.espn.com/apis/" +
    (year ? "site/" : "") +
    "v2/sports/soccer/" +
    code +
    (year
      ? "/scoreboard?dates=" + year + "&limit=1000"
      : "/standings" + (season ? "?season=" + season : ""));
  const { stdout } = await promisify(execFile)(
    "curl",
    ["-fsSL", "--max-time", "40", url],
    { maxBuffer: 60000000 },
  );
  return JSON.parse(stdout);
}
const dir = "snapshots";
fs.mkdirSync(dir, { recursive: true });
export const read = (c) => {
  try {
    return JSON.parse(fs.readFileSync(dir + "/" + c + ".json"));
  } catch {
    return null;
  }
};
export async function refresh(c, seed = false, persist = true) {
  const y = new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
  const fetchPart = (n) =>
    seed ? JSON.parse(fs.readFileSync("raw/" + c + n)) : get(c, n, y);
  const league = leagues.includes(codes.indexOf(c));
  const [a, b, s] = await Promise.all([
    fetchPart(y),
    fetchPart(y + 1),
    league ? fetchPart(0) : null,
  ]);
  const d = normalize(c, y, a, b, s);
  if (persist) fs.writeFileSync(dir + "/" + c + ".json", JSON.stringify(d));
  return d;
}
if (process.argv.includes("--seed"))
  for (const c of codes)
    try {
      await refresh(c, true);
    } catch (e) {
      console.error(c, e.message);
    }
if (process.argv.includes("--update"))
  for (const c of codes)
    try {
      await refresh(c);
    } catch (e) {
      console.warn("Keeping cached", c, e.message);
    }
if (process.argv.includes("--update"))
  await refreshPlayers(leagues.map((i) => codes[i]));
