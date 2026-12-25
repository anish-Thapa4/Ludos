// Read ESPN inputs for the updater, archive builder and development API.
// Only the explicit seed command writes files from this module.
import fs from "node:fs";
import { codes, leagues } from "../src/data/competitions.mjs";
import {
  scoreboardUrl,
  standingsUrl,
  seasonStart,
} from "../src/data/provider.mjs";
import { detailsIndex } from "../src/data/matchDetails.mjs";
import { normalize } from "../src/data/normalize.mjs";
import { atomicJSON, requestJSON, validateSnapshot } from "./snapshot-io.mjs";

export function loadScoreboard(code, year) {
  return requestJSON(scoreboardUrl(code, year), {
    validate(value) {
      if (!Array.isArray(value?.events)) throw Error("Malformed ESPN response");
    },
  });
}
export function loadStandings(code, year) {
  return requestJSON(standingsUrl(code, year), {
    validate(value) {
      if (!value?.children?.length) throw Error("Malformed ESPN response");
    },
  });
}

export async function loadSeason(
  code,
  year,
  { archive = false, seed = false, includeDetails = false } = {},
) {
  const raw = (key) => JSON.parse(fs.readFileSync("raw/" + code + key));
  const scores = (date) => (seed ? raw(date) : loadScoreboard(code, date));
  const table = () => (seed ? raw(0) : loadStandings(code, year));
  const [first, second, standings] = await Promise.all([
    scores(year),
    scores(year + 1),
    leagues.includes(codes.indexOf(code)) ? table() : null,
  ]);
  const feed = normalize(code, year, first, second, standings, archive);
  if (includeDetails && standings)
    feed.matchDetails = detailsIndex(feed.games, [
      ...first.events,
      ...second.events,
    ]);
  return feed;
}

export async function refresh(code, { seed = false } = {}) {
  const year = seasonStart();
  const file = "snapshots/" + code + ".json";
  let previous = null;
  try {
    previous = JSON.parse(fs.readFileSync(file));
  } catch {
    /* A new competition has no baseline yet. */
  }
  const feed = validateSnapshot(
    await loadSeason(code, year, { seed }),
    code,
    year,
    previous,
  );
  if (seed) {
    if (previous && previous.year !== year)
      throw Error("Use npm run refresh for safe season rollover");
    atomicJSON(file, feed);
  }
  return feed;
}
