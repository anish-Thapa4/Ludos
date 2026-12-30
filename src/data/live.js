// Active feeds merge only the relevant UTC dates. Other selected feeds
// use full seasons so fixture changes outside the live window are retained.
import { codes, leagues } from "./competitions.mjs";
import { scoreboardUrl, standingsUrl, seasonStart } from "./provider.mjs";
import { pollInterval, liveTimeout } from "./refreshPolicy.mjs";
import { inWindow } from "../utils/matchday.mjs";
import { normalize } from "./normalize.mjs";
import { initial, fetchCurrent } from "./feeds.js";

// Keep manual refresh scoped to the visible competition, live games and
// followed clubs, even when only a directory preview has been loaded.
export function manualFeeds(data, selected, tracked, active) {
  const followed = initial.flatMap((entry, i) =>
    tracked.some((id) => entry.members.includes(id)) ? [i] : [],
  );
  const order = new Set([selected, ...active, ...followed]);
  const now = Date.now();
  return [...order].filter(
    (i) => data[i] && now - data[i].updated >= pollInterval,
  );
}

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
