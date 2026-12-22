import { withState } from "./withState.mjs";
import { codes, leagues } from "./competitions.mjs";

import { inWindow } from "../utils/matchday.mjs";
import { unpack } from "./pack.mjs";
import directory from "virtual:snapshots";
import { read, save } from "../utils/storage.js";
async function loadDirectory() {
  try {
    const response = await fetch("./" + directory, {
      signal: AbortSignal.timeout(12000),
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
export const local = import.meta.env.DEV;
const pending = new Map();
export function fetchCurrent(i) {
  if (!pending.has(i)) {
    pending.set(
      i,
      fetch("./" + initial[i].file, { signal: AbortSignal.timeout(15000) })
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
export async function update(i, liveFeed) {
  const c = codes[i];
  if (local) {
    const r = await fetch("/api/update/" + c);
    if (!r.ok) throw Error();
    return r.json();
  }
  const { normalize } = await import("./normalize.mjs");
  const y = new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
  const get = async (year) =>
    (
      await fetch(
        "https://site.api.espn.com/apis/" +
          (year ? "site/" : "") +
          "v2/sports/soccer/" +
          c +
          (year
            ? "/scoreboard?dates=" + year + "&limit=1000"
            : "/standings?season=" + y),
        { signal: AbortSignal.timeout(30000) },
      )
    ).json();
  // A live poll needs the matchday, not two full calendar years.
  if (liveFeed) {
    const base = liveFeed.file ? await fetchCurrent(i) : liveFeed;
    const now = Date.now();
    const active = base.games.filter((game) => inWindow(game, now));
    const dates = [
      ...new Set(
        active.map((game) => game.date.slice(0, 10).replaceAll("-", "")),
      ),
    ];
    const results = await Promise.all(dates.map(get));
    const events = results.flatMap((result) => result.events);
    const standings = leagues.includes(i) ? await get(0) : null;
    return normalize(
      c,
      y,
      { events },
      { events: [] },
      standings,
      false,
      base.games,
    );
  }
  return normalize(
    c,
    y,
    ...(await Promise.all([
      get(y),
      get(y + 1),
      leagues.includes(i) ? get(0) : null,
    ])),
  );
}

// Apply the same display names and match history to bundled, cached and live feeds.
export function prepareCompetition(feed, code) {
  if (!feed) return feed;
  const club = (team) =>
    team.id === "598" ? { ...team, name: "Union Berlin" } : team;
  const games = feed.games
    .filter((g) => g.state !== "cancelled")
    .map((game) => ({
      ...withState(game),
      teams: game.teams.map(club),
    }));
  const table = feed.table?.map((team) => ({
    ...club(team),
    archived: feed.archived,
    matches: games.filter((game) => game.teams.some((t) => t.id === team.id)),
  }));
  return { ...feed, code, games, table };
}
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
