import * as standing from "../data/stats.mjs";
import { Loading, Action as FormaAction } from "@anish-thapa4/forma";
import {
  reducedMotion,
  scrollBehavior,
  revealOnEntry,
} from "../utils/motion.js";
import { Disclosure } from "./Disclosure.jsx";

import { tr } from "../utils/i18n.js";
import { color } from "../utils/football.js";
import { ChevronDown, Star } from "lucide-react";
import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

const StandingDetails = lazy(() =>
  import("./StandingDetails.jsx").then((m) => ({ default: m.StandingDetails })),
);
/**
 * Expandable standings row revealing a club's full season record, cup ties, and recent/next matches.
 * @param props
 */
export function StandingsRow({ team, tracked, track, showStats, hour12 }) {
  const [open, setOpen] = useState(false);
  const row = useRef(null);

  /**
   * Scrolls the expanded row into view within its table scroller, aligning to the start if taller than the viewport.
   */
  function revealDetails() {
    const scroller = row.current.closest(".standings-scroll");
    const bottom = Math.min(
      window.innerHeight,
      scroller?.getBoundingClientRect().bottom ?? Infinity,
    );
    if (row.current.getBoundingClientRect().bottom > bottom) {
      row.current.scrollIntoView({
        // Keep tall details reachable when only a few table rows are visible.
        block:
          row.current.offsetHeight >
          (scroller?.clientHeight ?? window.innerHeight)
            ? "start"
            : "end",
        behavior: scrollBehavior(),
      });
    }
  }
  useEffect(() => {
    if (open && reducedMotion()) revealDetails();
  }, [open]);
  return (
    <div
      ref={row}
      id={"standing-" + team.id}
      className={"row scroll-mt-20 scroll-mb-5 " + (tracked ? "tracked" : "")}
    >
      <div
        className="columns"
        role="row"
        ref={revealOnEntry}
        onClick={(event) => {
          if (!event.target.closest("button, a")) setOpen((value) => !value);
        }}
      >
        <span role="cell" className="position">
          <em style={{ background: color(team.zone) }} />
          {standing.rank(team)}
        </span>
        <div role="cell" className="team">
          <ClubCrest team={team} />
          <div>
            <FormaAction
              className="standing-toggle"
              tooltip={team.name}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {team.name}
            </FormaAction>
            {tracked && (
              <Star size={13} fill="currentColor" className="inline ml-1" />
            )}
            <span className="mobile">
              <FormGuide team={team} />
            </span>
          </div>
        </div>
        {standing.columns(team).map((x, i) => (
          <span
            key={i}
            role="cell"
            className={i === 0 || i === 6 ? "key-stat" : "desktop"}
          >
            {x}
          </span>
        ))}
        <strong role="cell">{standing.points(team)}</strong>
        <span role="cell" className="desktop form-column">
          <FormGuide team={team} />
        </span>
        <ChevronDown
          size={16}
          style={{ transform: open ? "rotate(180deg)" : "" }}
        />
      </div>
      <Disclosure open={open} onOpened={revealDetails}>
        <div role="row">
          <div role="cell" aria-colspan={11}>
            <Suspense fallback={<Loading label={tr("Loading…")} />}>
              <StandingDetails
                hour12={hour12}
                showStats={showStats}
                team={team}
                tracked={tracked}
                onToggle={() => track(team.id)}
              />
            </Suspense>
          </div>
        </div>
      </Disclosure>
    </div>
  );
}
