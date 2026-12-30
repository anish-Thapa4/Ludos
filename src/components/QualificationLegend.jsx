import * as standing from "../data/stats.mjs";
import { createPortal } from "react-dom";

import { Action } from "@anish-thapa4/forma";
import { lazy, Suspense, useState } from "react";
import { color } from "../utils/football.js";
const Dialog = lazy(() =>
  import("./Dialog.jsx").then((m) => ({ default: m.Dialog })),
);

/**
 * Collapses contiguous table ranks sharing a qualification zone into readable ranges (keeping gaps distinct).
 * @param entries
 */
function positionRanges(entries) {
  const ranges = [];
  for (const team of entries) {
    const rank = Number(standing.rank(team));
    const last = ranges.at(-1);
    if (last && rank === last.end + 1) last.end = rank;
    else ranges.push({ start: rank, end: rank });
  }
  return ranges
    .map(({ start, end }) => (start === end ? start : start + "–" + end))
    .join(", ");
}

/**
 * Renders qualification zone definitions inline (for Learn) or inside a dialog triggered by a help button.
 * @param props
 */
export function QualificationLegend({ table, places = false }) {
  const [open, setOpen] = useState(false);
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
    <>
      <Action
        className="places-help"
        aria-label="League places"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        ?
      </Action>
      {open &&
        createPortal(
          <Suspense fallback={null}>
            <Dialog title="League places" close={() => setOpen(false)}>
              {list}
            </Dialog>
          </Suspense>,
          document.body,
        )}
    </>
  );
}
