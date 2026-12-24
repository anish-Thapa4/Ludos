// A directory preview carries a file path until its full schedule arrives.
// Never let a slow static response overwrite a live update that cleared it.
import { useCallback, useEffect, useState, useRef } from "react";
import { codes } from "./competitions.mjs";
import { initial, prepareCompetition, fetchCurrent } from "./feeds.js";

import { read, save } from "../utils/storage.js";

export function startingFeeds() {
  return initial.map((entry, i) => {
    const old = read("snapshot" + i);
    const cached =
      old?.year === entry.year &&
      old.updated >= entry.updated &&
      old.games?.length &&
      (!entry.table || old.table?.length);
    return prepareCompetition(cached ? old : entry, codes[i]);
  });
}

export function useCurrent(data, setData, selected, clubs) {
  const inflight = useRef(new Set());
  const [failed, setFailed] = useState([]);
  const ensure = useCallback(
    async (i) => {
      const { year } = initial[i];
      if (inflight.current.has(i)) return;
      inflight.current.add(i);
      try {
        const feed = await fetchCurrent(i);
        if (feed.year !== year || !feed.games.length)
          throw Error("Invalid feed");
        const ready = prepareCompetition(feed, codes[i]);
        if (!(read("snapshot" + i)?.updated > feed.updated))
          save("snapshot" + i, feed);
        setData((old) =>
          old.map((entry, j) => (j === i && entry.file ? ready : entry)),
        );
      } catch {
        // A new directory can arrive before its full schedule is available.
        // Keep the prior season-matching copy visible and retry the new file.
        const saved = read("snapshot" + i);
        if (saved?.year === year) {
          const backup = prepareCompetition(saved, codes[i]);
          setData((old) =>
            old.map((entry, j) =>
              j === i && entry.file ? { ...backup, file: entry.file } : entry,
            ),
          );
        }
        setFailed((old) => [...old, i]);
      } finally {
        inflight.current.delete(i);
      }
    },
    [setData],
  );
  const required = [];
  for (const [index, entry] of initial.entries()) {
    if (!data[index].file) continue;
    if (index === selected || clubs.some((id) => entry.members.includes(id)))
      required.push(index);
  }
  const key = required.join(",");
  useEffect(() => {
    if (!key) return;
    for (const id of key.split(",").map(Number))
      if (!failed.includes(id)) ensure(id);
  }, [key, failed, ensure]);
  return {
    loading: required.some((id) => !failed.includes(id)),
    error: required.some((id) => failed.includes(id)),
    retry: () => setFailed([]),
  };
}
