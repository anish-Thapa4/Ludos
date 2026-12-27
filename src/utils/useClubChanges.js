import * as standing from "../data/stats.mjs";
import { leagues } from "../data/competitions.mjs";
import { read, save } from "../utils/storage.js";
import { useEffect, useMemo, useRef } from "react";
import { competitionNames, formatPosition } from "./football.js";

const key = "clubPositions";
function readPositions() {
  try {
    return read(key) || {};
  } catch {
    return {};
  }
}

/**
 * Compares tracked clubs' current ranks and points against the last viewed snapshot stored in localStorage.
 * Updates the saved baseline only while `viewing` is true so page switches preserve the comparison.
 * @param {Array<object>} data
 * @param {string[]} trackedIds
 * @param {boolean} viewing
 * @returns {Array<object>}
 */
export function useClubChanges(data, trackedIds, viewing) {
  const previous = useRef(null);
  if (!previous.current) previous.current = readPositions();
  const saved = useRef({ ...previous.current });
  const positions = useMemo(() => {
    const next = {};
    leagues.forEach((league) => {
      const { table, updated, season } = data[league];
      for (const team of table) {
        if (!trackedIds.includes(team.id)) continue;
        const rank = Number(standing.rank(team)),
          points = Number(standing.points(team));
        if (!rank || !Number.isFinite(points)) continue;
        next[league + "-" + team.id] = { rank, points, season, updated };
      }
    });
    return next;
  }, [data, trackedIds]);

  const changes = [];
  for (const [id, current] of Object.entries(positions)) {
    const old = previous.current[id];
    if (!old || old.season !== current.season || old.updated >= current.updated)
      continue;
    const [league, club] = id.split("-");
    const delta = current.points - old.points;
    if (!delta && current.rank === old.rank) continue;
    const team = data[league].table.find((team) => team.id === club);
    changes.push({
      id,
      name: team.name,
      logo: team.logo,
      league: competitionNames[league],
      from: old.updated,
      to: current.updated,
      rank:
        old.rank === current.rank
          ? formatPosition(current.rank)
          : formatPosition(old.rank) + " → " + formatPosition(current.rank),
      points:
        (delta > 0 ? "+" : "") +
        delta +
        (Math.abs(delta) === 1 ? " pt" : " pts"),
    });
  }

  useEffect(() => {
    const baseline = previous.current;
    for (const id of Object.keys(baseline)) {
      if (!positions[id]) {
        delete baseline[id];
        delete saved.current[id];
      }
    }
    for (const [id, entry] of Object.entries(positions)) {
      if (baseline[id]?.season !== entry.season) baseline[id] = entry;
      if (viewing || saved.current[id]?.season !== entry.season)
        saved.current[id] = entry;
    }
    try {
      save(key, saved.current);
    } catch {
      // Browsing still works if the device has no storage available.
    }
  }, [positions, viewing]);
  return changes;
}
