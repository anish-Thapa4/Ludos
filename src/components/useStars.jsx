import { useEffect, useState } from "react";
import { useStored } from "../utils/useStored.js";
import { Action } from "@anish-thapa4/forma";
import { Star } from "lucide-react";
import { competitionNames, codes } from "../data/competitions.mjs";
import { tr } from "../utils/i18n.js";

import { trackEvent } from "../utils/appEvents.js";
import { resolveFixture } from "../utils/season/predictions.mjs";

// Share the 50-match limit and eviction policy across Planner and My Clubs.
export function useStars(data) {
  const [stars, setStars] = useStored("starredFixtures", []);
  const [feeds, setFeeds] = useState([]);
  const required = stars.some((item) => !codes.includes(item.code));
  const language = document.documentElement.lang;
  useEffect(() => {
    if (required)
      import("../pages/international/schedule.js")
        .then((m) => setFeeds(m.nationalFeeds()))
        .catch(() => setFeeds([]));
  }, [required, language]);
  function resolve(item) {
    if (!codes.includes(item.code))
      return resolveFixture(
        feeds.find((f) => f.code === item.code),
        item,
      );
    const i = codes.indexOf(item.code);
    const game = resolveFixture(data[i], item);
    return (
      game && { ...game, competitionIndex: i, competition: competitionNames[i] }
    );
  }
  const sorted = stars
    .map((item) => ({ item, game: resolve(item) }))
    .sort(
      (a, b) =>
        Date.parse(a.game?.date ?? a.item.date) -
        Date.parse(b.game?.date ?? b.item.date),
    );
  const oldest = sorted.find(
    ({ game, item }) => Date.parse(game?.date ?? item.date) < Date.now(),
  );
  function unstar(item) {
    setStars(stars.filter((s) => s.id !== item.id));
  }
  function starButton(item, description = "") {
    if (!item) return null;
    const star = stars.find((s) => s.id === item.id);
    const full = !star && stars.length >= 50 && !oldest;
    return (
      <Action
        className="circle"
        aria-label={
          tr(star ? "Unstar" : full ? "50 stars saved" : "Star") +
          (description ? " · " + description : "")
        }
        disabled={full}
        aria-pressed={!!star}
        onClick={() => {
          if (star) return unstar(star);
          const keep =
            stars.length >= 50 ? stars.filter((s) => s !== oldest.item) : stars;
          setStars([...keep, item]);
          trackEvent("fixture_starred");
        }}
      >
        <Star size={17} fill={star ? "currentColor" : "none"} />
      </Action>
    );
  }
  return { sorted, unstar, starButton };
}
