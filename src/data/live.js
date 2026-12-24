// Loaded on first refresh. Manual refresh replaces the entire season.
// Automatic refresh merges only the active UTC match dates into a full feed.
import { codes, leagues } from "./competitions.mjs";
import { scoreboardUrl, standingsUrl, seasonStart } from "./provider.mjs";
import { liveTimeout } from "./refreshPolicy.mjs";
import { inWindow } from "../utils/matchday.mjs";
import { normalize } from "./normalize.mjs";
import { fetchCurrent } from "./feeds.js";

async function request(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(liveTimeout),
  });
  if (!response.ok) throw Error("ESPN returned HTTP " + response.status);
  return response.json();
}

/**
 * Fetches live ESPN data (or the local `/api/update` proxy in dev) for one competition.
 * Manual refreshes replace the full season; automatic polls merge only active UTC match dates.
 * @param index Competition index.
 * @param liveFeed Current feed for incremental merges, or `null` for a full season fetch.
 */
export async function update(index, liveFeed) {
  const code = codes[index];
  if (import.meta.env.DEV) {
    const response = await fetch("/api/update/" + code);
    if (!response.ok) throw Error("Local refresh failed");
    return response.json();
  }
  const year = seasonStart();
  const scoreboard = (dates) => request(scoreboardUrl(code, dates));
  const standings = () =>
    leagues.includes(index) ? request(standingsUrl(code, year)) : null;
  if (!liveFeed) {
    const [first, second, table] = await Promise.all([
      scoreboard(year),
      scoreboard(year + 1),
      standings(),
    ]);
    return normalize(code, year, first, second, table);
  }
  const base = liveFeed.file ? await fetchCurrent(index) : liveFeed;
  const now = Date.now();
  const dates = new Set();
  for (const game of base.games) {
    if (inWindow(game, now))
      dates.add(game.date.slice(0, 10).replaceAll("-", ""));
  }
  const results = await Promise.all(Array.from(dates, scoreboard));
  const events = results.flatMap((result) => result.events);
  return normalize(
    code,
    year,
    { events },
    { events: [] },
    await standings(),
    false,
    base.games,
  );
}
