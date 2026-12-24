// Archive responses are keyed by path so switching seasons never displays the previous table.
import { useEffect, useState } from "react";
import { initial, prepareCompetition } from "./feeds.js";
import { codes, seasonYears } from "./competitions.mjs";
import { unpack } from "./pack.mjs";

import archives from "virtual:archives";
export const current = initial[0].year;
export const yearsFor = (id) =>
  seasonYears(current).filter(
    (year) => year === current || archives.includes(year + "/" + codes[id]),
  );
/**
 * Fetches and unpacks an archived competition season, keying results by path so stale tables never flash on switch.
 * @param id Competition index.
 * @param year Season start year.
 */
export function useArchive(id, year) {
  const [result, setResult] = useState({});
  const [attempt, retry] = useState(0);
  const path = "./archive/" + year + "/" + codes[id] + ".json";
  useEffect(() => {
    if (year === current) return;
    const request = new AbortController();
    fetch(path, { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error("Archive unavailable");
        return response.json();
      })
      .then((json) => {
        if (json.year !== year) throw Error("Unexpected season");
        const feed = prepareCompetition(
          { ...unpack(json), archived: true },
          codes[id],
        );
        if (!request.signal.aborted) setResult({ path, feed });
      })
      .catch(() => {
        if (!request.signal.aborted) setResult({ path, error: true });
      });
    return () => request.abort();
  }, [id, path, year, attempt]);
  return {
    ...(result.path === path ? result : {}),
    retry: () => {
      setResult({});
      retry((n) => n + 1);
    },
  };
}
