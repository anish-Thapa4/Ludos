// The board, search and lineups share only valid, published leaderboard snapshots.
// Failed requests aren't cached so a later open or an explicit retry can recover.
import { scheduleTimeout } from "./refreshPolicy.mjs";
import { codes, competitionNames } from "./competitions.mjs";

const requests = new Map();

export function validPlayers(rows) {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.every(
      (p) =>
        [p?.id, p?.teamId].every(
          (id) => typeof id === "string" && /^\d+$/.test(id),
        ) &&
        [p.name, p.team].every((v) => typeof v === "string" && v.trim()) &&
        [p.apps, p.goals, p.assists].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ) &&
        [p.goalsRank, p.assistsRank].every(
          (n) => n == null || (Number.isSafeInteger(n) && n > 0),
        ),
    ) &&
    new Set(rows.map((p) => p.id)).size === rows.length
  );
}

async function load(index) {
  try {
    const res = await fetch("./players/" + codes[index] + ".json", {
      signal: AbortSignal.timeout(scheduleTimeout),
    });
    if (res.ok) {
      const { players, updated } = await res.json();
      if (validPlayers(players))
        return players.map((p) => ({
          ...p,
          index,
          league: competitionNames[index],
          updated:
            Number.isFinite(new Date(updated).getTime()) && updated > 0
              ? updated
              : null,
        }));
    }
  } catch {
    // Keep the other competitions usable if one feed is offline.
  }
  requests.delete(index);
  return [];
}

export function fetchPlayers(index) {
  if (!requests.has(index)) requests.set(index, load(index));
  return requests.get(index);
}
