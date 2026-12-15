import { StandingDetails } from "./StandingDetails.jsx";
import { color } from "../utils/football.js";
import { ChevronDown, Star } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Expands a team’s standing to show its season record and next opponent.
export function StandingsRow({ team, tracked, track }) {
  const [open, setOpen] = useState(false);
  const row = useRef(null);

  useEffect(() => {
    if (!open) return;
    const scroller = row.current.closest(".standings-scroll");
    const bottom = Math.min(
      window.innerHeight,
      scroller?.getBoundingClientRect().bottom ?? Infinity,
    );
    if (row.current.getBoundingClientRect().bottom > bottom) {
      row.current.scrollIntoView({
        block: "nearest",
        behavior:
          document.documentElement.dataset.still === "true" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
      });
    }
  }, [open]);
  return (
    <div
      ref={row}
      id={"standing-" + team.id}
      className={"row scroll-mb-5 " + (tracked ? "tracked" : "")}
    >
      <button
        className="block w-full"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <div className="columns">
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
            <span key={i} className="desktop">
              {x}
            </span>
          ))}
          <strong>{team.stats[8]}</strong>
          <span className="desktop">
            <FormGuide team={team} />
          </span>
          <ChevronDown
            size={16}
            style={{ transform: open ? "rotate(180deg)" : "" }}
          />
        </div>
      </button>
      {open && (
        <StandingDetails
          team={team}
          tracked={tracked}
          onToggle={() => track(team.id)}
        />
      )}
    </div>
  );
}
