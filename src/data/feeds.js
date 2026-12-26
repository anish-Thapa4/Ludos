// Bootstrap the compact directory once. Share in-flight full schedules
// between page loads, search and live polling, including their failures.
import { directoryTimeout, scheduleTimeout } from "./refreshPolicy.mjs";
import { withState } from "./withState.mjs";
import { codes } from "./competitions.mjs";

import { unpack } from "./pack.mjs";
import directory from "virtual:snapshots";
import { read, save } from "../utils/storage.js";
/**
 * Fetches the compact competition directory, falling back to the cached copy if the request fails.
 */
async function loadDirectory() {
  try {
    const response = await fetch("./" + directory, {
      signal: AbortSignal.timeout(directoryTimeout),
    });
    if (!response.ok) throw Error("Directory unavailable");
    const entries = await response.json();
    if (entries.length !== codes.length) throw Error("Incomplete directory");
    if (read("directory")?.file !== directory)
      save("directory", { file: directory, entries });
    return entries;
  } catch (error) {
    const cache = read("directory");
    if (cache?.entries?.length === codes.length) return cache.entries;
    const warning = document.createElement("p");
    warning.setAttribute("role", "alert");
    warning.textContent =
      "Couldn’t load the football directory. Reload to retry.";
    document.body.prepend(warning);
    throw error;
  }
}
export const initial = await loadDirectory();

const pending = new Map();
/**
 * Fetches and unpacks the full current-season schedule for one competition, deduplicating in-flight requests.
 * @param i Competition index.
 */
export function fetchCurrent(i) {
  if (!pending.has(i)) {
    pending.set(
      i,
      fetch("./" + initial[i].file, {
        signal: AbortSignal.timeout(scheduleTimeout),
      })
        .then((r) => {
          if (!r.ok) throw Error("Missing feed");
          return r.json();
        })
        .then(unpack)
        .finally(() => pending.delete(i)),
    );
  }
  return pending.get(i);
}
/**
 * Normalizes display names, attaches explicit match state, and links each table row to its matches.
 * Applied identically to bundled, cached, and live competition feeds.
 * @param feed
 * @param code ESPN competition code.
 */
export function prepareCompetition(feed, code) {
  if (!feed) return feed;
  const club = (team) =>
    team.id === "598" ? { ...team, name: "Union Berlin" } : team;
  const games = feed.games
    .filter((g) => g.state !== "cancelled")
    .map((game) => ({
      ...withState(game),
      competitionIndex: codes.indexOf(code),
      teams: game.teams.map(club),
    }));
  const table = feed.table?.map((team) => ({
    ...club(team),
    archived: feed.archived,
    matches: games.filter((game) => game.teams.some((t) => t.id === team.id)),
  }));
  return { ...feed, code, games, table };
}
/**
 * Loads the published player leaderboard JSON for a competition, returning an empty list on failure.
 * @param code ESPN competition code.
 */
export async function fetchPlayers(code) {
  try {
    const res = await fetch("./players/" + code + ".json");
    if (!res.ok) return [];
    const { players } = await res.json();
    return Array.isArray(players) ? players : [];
  } catch {
    return [];
  }
}
