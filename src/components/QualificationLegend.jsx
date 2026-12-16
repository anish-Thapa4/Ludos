import { read, save } from "../utils/storage.js";
import { Disclosure } from "./Disclosure.jsx";
import { ChevronDown, Star } from "lucide-react";
import { useState } from "react";
import { color } from "../utils/football.js";

// Keep separate runs distinct when a cup result changes the qualifying places.
function positionRanges(entries) {
  const ranges = [];
  for (const team of entries) {
    const rank = Number(team.stats[0]);
    const last = ranges.at(-1);
    if (last && rank === last.end + 1) last.end = rank;
    else ranges.push({ start: rank, end: rank });
  }
  return ranges
    .map(({ start, end }) => (start === end ? start : start + "–" + end))
    .join(", ");
}

// Both the league guide and Learn use the complete table, even when a search is active.
export function QualificationLegend({
  table,
  places = false,
  tracked = false,
  wide,
}) {
  const [choice, setChoice] = useState(() => read("leaguePlaces") ?? null);
  const open = choice === null ? wide : choice === "open";
  function toggle() {
    const next = open ? "closed" : "open";
    save("leaguePlaces", next);
    setChoice(next);
  }
  const zones = Object.entries(
    Object.groupBy(
      table.filter((team) => team.zone),
      (team) => team.zone,
    ),
  );
  if (!zones.length) return null;
  const list = (
    <dl className="zone-list">
      {zones.map(([zone, entries]) => (
        <div key={zone} className="zone-line">
          <dt>
            <span style={{ backgroundColor: color(zone) }} />
            {zone}
          </dt>
          <dd>{positionRanges(entries)}</dd>
        </div>
      ))}
    </dl>
  );
  if (places) return list;
  return (
    <section className="card league-guide">
      <button
        className="flex w-full items-center gap-2 text-left"
        aria-expanded={open}
        onClick={toggle}
      >
        <span className="font-display text-base font-bold tracking-tight">
          League places
        </span>
        <span className="grow" />
        {tracked && (
          <span className="flex items-center gap-1 text-xs text-muted">
            <Star size={12} fill="currentColor" />
            Tracked
          </span>
        )}
        <ChevronDown
          size={16}
          className={
            "text-muted transition-transform " + (open ? "rotate-180" : "")
          }
        />
      </button>
      <Disclosure open={open}>{list}</Disclosure>
    </section>
  );
}
