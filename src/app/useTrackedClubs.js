// Retain unavailable IDs in storage. Clubs may drop out of the directory
// between seasons and return later. Only visible clubs participate in routing.
import { useState, useCallback, useMemo } from "react";
import { proposal, importClubs } from "../utils/tracking.mjs";
import { read, save } from "../utils/storage.js";
import { clubIndex } from "../utils/clubs.js";
import { planFirstStar, trackEvent } from "../utils/analytics.mjs";

export function useTrackedClubs(data) {
  const [trackedIds, setTrackedIds] = useState(
    () => read("trackedClubs") || [],
  );
  const [feedback, setFeedback] = useState(null);
  const dismiss = useCallback(() => setFeedback(null), []);
  const [primary, setPrimary] = useState(() => read("primaryClub"));
  const clubs = useMemo(() => clubIndex(data), [data]);
  const available = useMemo(
    () => trackedIds.filter((id) => clubs[id]),
    [trackedIds, clubs],
  );
  const primaryId = available.includes(primary) ? primary : available[0];
  const saved = useMemo(
    () =>
      available.toSorted(
        (a, b) => Number(b === primaryId) - Number(a === primaryId),
      ),
    [available, primaryId],
  );
  const [shared, setShared] = useState(() =>
    proposal(new URL(location.href), new URL(document.baseURI), clubs),
  );
  function dismissImport() {
    const url = new URL(location.href);
    url.searchParams.delete("track");
    url.searchParams.delete("primary");
    history.replaceState(history.state, "", url);
    setShared(null);
  }
  function acceptImport(replace, viewClubs) {
    const next = importClubs(shared, trackedIds, primaryId, replace);
    storeClubs(next.ids);
    choosePrimary(next.primary);
    save("onboarded", true);
    dismissImport();
    trackEvent("tracking_link_import");
    setFeedback({
      message: "My Clubs updated",
      label: "View",
      action: viewClubs,
    });
  }
  function choosePrimary(id) {
    setPrimary(id);
    save("primaryClub", id);
  }
  function storeClubs(ids) {
    setTrackedIds(ids);
    save("trackedClubs", ids);
  }
  function toggleClub(id, viewClubs) {
    const remove = trackedIds.includes(id);
    const next = remove
      ? trackedIds.filter((x) => x !== id)
      : [...trackedIds, id];
    storeClubs(next);
    if (!remove) {
      const star = planFirstStar(read("analytics"));
      if (star.events.length) {
        save("analytics", star.state);
        trackEvent("club_starred_first");
      }
    }
    save("onboarded", true);
    if (remove && id === primaryId)
      choosePrimary(next.find((x) => clubs[x]) ?? null);
    setFeedback({
      message:
        clubs[id][0].name +
        (remove ? " removed from My Clubs" : " added to My Clubs"),
      label: remove ? "Undo" : "View",
      action: remove
        ? () => {
            storeClubs(trackedIds);
            choosePrimary(primaryId);
          }
        : viewClubs,
    });
  }
  return {
    clubs,
    trackedIds,
    saved,
    primaryId,
    choosePrimary,
    toggleClub,
    feedback,
    dismiss,
    shared,
    acceptImport,
    dismissImport,
  };
}
