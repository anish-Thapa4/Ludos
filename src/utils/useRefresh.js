// Limit simultaneous requests and back off independently per competition.
// A failed attempt leaves the last usable schedule on screen.
import {
  pollInterval,
  maxRetryDelay,
  refreshConcurrency,
} from "../data/refreshPolicy.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { prepareCompetition } from "../data/feeds.js";
import { codes } from "../data/competitions.mjs";
import { current } from "../data/season.js";
import { save } from "./storage.js";
import { activeFeeds } from "./matchday.mjs";

/**
 * Polls active competition feeds with bounded concurrency and per-feed exponential backoff on failure.
 * Keeps the last usable snapshot on screen when a refresh attempt fails or the tab is hidden.
 * @param {Array<object>} data
 * @param {Function} setData
 * @param {boolean} enabled
 * @param {string[]} trackedIds
 * @param {number} selected
 * @returns {{ refresh: () => Promise<void>, refreshing: boolean, notice: string, active: number[], now: number }}
 */
export function useRefresh(data, setData, enabled, trackedIds, selected) {
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const [now, tick] = useState(Date.now);
  const [failedFeeds, setFailedFeeds] = useState(new Set());
  const attempts = useRef(new Map());
  const busy = useRef(false);
  const banner = useRef();
  const run = useCallback(
    async (jobs, automatic = false, live = []) => {
      if (busy.current || !jobs.length) return;
      busy.current = true;
      clearTimeout(banner.current);
      setRefreshing(true);
      const failures = new Set(),
        attempted = [...jobs];
      let failed = false;
      await Promise.all(
        Array.from({ length: refreshConcurrency }, async () => {
          while (jobs.length && !(automatic && document.hidden)) {
            const i = jobs.shift();
            const last = attempts.current.get(i);
            try {
              const { update } = await import("../data/live.js");
              const res = await update(
                i,
                automatic || live.includes(i) ? data[i] : null,
              );
              if (res.year !== current || !res.games?.length)
                throw Error("Invalid season");
              const feed = prepareCompetition(res, codes[i]);
              save("snapshot" + i, res);
              setData((old) =>
                old.map((competition, j) => (j === i ? feed : competition)),
              );
              attempts.current.set(i, {
                after: Date.now() + pollInterval,
                delay: pollInterval,
              });
            } catch {
              failed = true;
              failures.add(i);
              const delay = Math.min(
                (last?.delay ?? pollInterval) * 2,
                maxRetryDelay,
              );
              attempts.current.set(i, { after: Date.now() + delay, delay });
            }
          }
        }),
      );
      setFailedFeeds((old) => {
        const next = new Set(old);
        for (const id of attempted)
          if (!jobs.includes(id)) {
            if (failures.has(id)) next.add(id);
            else next.delete(id);
          }
        return next;
      });
      busy.current = false;
      setRefreshing(false);
      setNotice(
        failed
          ? "Refresh failed. Showing saved scores."
          : automatic
            ? ""
            : "Updated",
      );
      banner.current = setTimeout(() => setNotice(""), 6000);
    },
    [setData, data],
  );
  useEffect(() => () => clearTimeout(banner.current), []);
  useEffect(() => {
    let timer;
    function check() {
      clearTimeout(timer);
      if (document.hidden) return;
      const at = Date.now();
      tick(at);
      let delay = pollInterval;
      if (enabled) {
        const jobs = [];
        for (const i of activeFeeds(data, trackedIds, at)) {
          const wait =
            Math.max(
              data[i].updated + pollInterval,
              attempts.current.get(i)?.after ?? 0,
            ) - at;
          if (wait <= 0) jobs.push(i);
          else delay = Math.min(delay, wait);
        }
        run(jobs, true);
      }
      timer = setTimeout(check, delay);
    }
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [run, enabled, data, trackedIds]);
  const active = activeFeeds(data, trackedIds, now);
  return {
    failedFeeds,
    retry: (index) => run([index]),
    refresh: async () => {
      const { manualFeeds } = await import("../data/live.js");
      return run(
        manualFeeds(data, selected, trackedIds, active),
        false,
        active,
      );
    },
    refreshing,
    notice,
    active,
    now,
  };
}
