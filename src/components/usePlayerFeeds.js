import { useEffect, useState, useMemo } from "react";
import { fetchPlayers } from "../data/playerFeeds.mjs";
import { leagues } from "../data/competitions.mjs";

export function usePlayerFeeds(ids) {
  const [feeds, set] = useState({});
  const key = ids.filter((i) => !feeds[i]).join(",");
  useEffect(() => {
    if (!key) return;
    let active = true;
    for (const id of key.split(",").map(Number)) {
      fetchPlayers(id).then((rows) => {
        if (active) set((previous) => ({ ...previous, [id]: rows }));
      });
    }
    return () => {
      active = false;
    };
  }, [key]);
  const entries = useMemo(
    () => leagues.flatMap((i) => feeds[i] ?? []),
    [feeds],
  );
  const missing = ids.filter((i) => !feeds[i]?.length && feeds[i]);
  function retry() {
    set((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([, rows]) => rows.length),
      ),
    );
  }
  return { feeds, entries, ready: !key, missing, retry };
}
