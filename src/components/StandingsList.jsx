import { Search as EmptyIcon } from "lucide-react";
import { EmptyState } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { useLayoutEffect, useRef } from "react";
import { StandingsRow } from "./StandingsRow.jsx";

/**
 * Renders standings rows inside a container capped to the measured height of `visibleRows` closed rows.
 * Remeasures via ResizeObserver so wrapping, fonts, and compact mode respect the chosen row limit.
 * @param props
 */
export function StandingsList({
  teams,
  hour12,
  visibleRows,
  trackedIds,
  track,
  showStats,
}) {
  const list = useRef(null);
  const limited = visibleRows > 0 && teams.length > visibleRows;
  useLayoutEffect(() => {
    const container = list.current;
    if (!container) return;
    container.scrollTop = 0;
    if (!limited) {
      container.style.removeProperty("max-height");
      return;
    }
    const rows = Array.from(container.children).slice(0, visibleRows);
    function measure() {
      const height = rows.reduce(
        (sum, row) =>
          sum +
          row.firstElementChild.offsetHeight +
          parseFloat(getComputedStyle(row).borderTopWidth),
        0,
      );
      if (height) container.style.maxHeight = height + "px";
    }
    const observer = new ResizeObserver(measure);
    rows.forEach((row) => observer.observe(row.firstElementChild));
    measure();
    return () => observer.disconnect();
  }, [teams, visibleRows, limited]);
  if (!teams.length)
    return (
      <EmptyState
        icon={<EmptyIcon size={24} />}
        title={tr("No matching teams.")}
      />
    );
  return (
    <div
      ref={list}
      className={limited ? "standings-scroll" : ""}
      role="rowgroup"
      tabIndex={limited ? 0 : undefined}
    >
      {teams.map((team) => (
        <StandingsRow
          hour12={hour12}
          showStats={showStats}
          key={team.id}
          team={team}
          track={track}
          tracked={trackedIds.includes(team.id)}
        />
      ))}
    </div>
  );
}
