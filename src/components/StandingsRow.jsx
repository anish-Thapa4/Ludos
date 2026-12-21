import { Action as FormaAction } from "@anish-thapa4/forma";
import {
  reducedMotion,
  scrollBehavior,
  revealOnEntry,
} from "../utils/motion.js";
import { Disclosure } from "./Disclosure.jsx";
import { StandingDetails } from "./StandingDetails.jsx";
import { color } from "../utils/football.js";
import { ChevronDown, Star } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Expands a team’s standing to show its season record and form.
export function StandingsRow({ team, tracked, track, showStats, hour12 }) {
  const [open, setOpen] = useState(false);
  const row = useRef(null);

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
      <FormaAction
        tooltip={team.name}
        className="block w-full"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <div className="columns" ref={revealOnEntry}>
          <span className="position">
            <em style={{ background: color(team.zone) }} />
            {team.stats[0]}
          </span>
          <div className="team">
            <ClubCrest team={team} />
            <div>
              {team.name}
              {tracked && (
                <Star size={13} fill="currentColor" className="inline ml-1" />
              )}
              <span className="mobile">
                <FormGuide team={team} />
              </span>
            </div>
          </div>
          {team.stats.slice(1, 8).map((x, i) => (
            <span
              key={i}
              className={i === 0 || i === 6 ? "key-stat" : "desktop"}
            >
              {x}
            </span>
          ))}
          <strong>{team.stats[8]}</strong>
          <span className="desktop form-column">
            <FormGuide team={team} />
          </span>
          <ChevronDown
            size={16}
            style={{ transform: open ? "rotate(180deg)" : "" }}
          />
        </div>
      </FormaAction>
      <Disclosure open={open} onOpened={revealDetails}>
        <StandingDetails
          hour12={hour12}
          showStats={showStats}
          team={team}
          tracked={tracked}
          onToggle={() => track(team.id)}
        />
      </Disclosure>
    </div>
  );
}
