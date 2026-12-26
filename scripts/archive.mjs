// Adjacent seasons share a scoreboard year. Cache the requests per competition.
import { detailsIndex } from "../src/data/matchDetails.mjs";
import fs from "node:fs";
import { loadScoreboard, loadStandings } from "./espn.mjs";
import { seasonStart } from "../src/data/provider.mjs";
import { normalize } from "../src/data/normalize.mjs";
import { codes, leagues, seasonYears } from "../src/data/competitions.mjs";
import { atomicJSON, validateSnapshot } from "./snapshot-io.mjs";
import { pack } from "../src/data/pack.mjs";

const current = seasonStart();
const cache = process.env.ESPN_CACHE;
for (const [id, code] of codes.entries()) {
  const years = new Map();
  function load(y, standings = false) {
    const key = code + "-" + y + (standings ? "-s" : "");
    if (!years.has(key))
      years.set(
        key,
        cache
          ? JSON.parse(fs.readFileSync(cache + "/" + key))
          : standings
            ? loadStandings(code, y)
            : loadScoreboard(code, y),
      );
    return years.get(key);
  }
  for (const year of seasonYears(current)) {
    const archive = year !== current;
    const dir = archive ? "public/archive/" + year : "snapshots";
    const path = dir + "/" + code + ".json";
    if (!archive && !process.argv.includes("--current")) continue;
    if (
      archive &&
      ((fs.existsSync(path) && !process.argv.includes("--rebuild")) ||
        (year === 2021 && code === "friendly.emirates_cup"))
    )
      continue;
    const inputs = await Promise.all([
      load(year),
      load(year + 1),
      leagues.includes(id) ? load(year, true) : null,
    ]);
    const feed = normalize(code, year, ...inputs, archive);
    validateSnapshot(feed, code, year, undefined, archive);
    atomicJSON(
      `public/matches/${year}/${code}.json`,
      detailsIndex(feed.games, [...inputs[0].events, ...inputs[1].events]),
    );
    atomicJSON(path, archive ? pack(feed) : feed);
    console.log(path, feed.games.length);
  }
}
