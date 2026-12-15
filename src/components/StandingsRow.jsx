import { statLabels, color } from "../utils/football.js";
import { ChevronDown, Star } from "lucide-react";
import { useState } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

export function StandingsRow({ team, tracked }) {
  let [open, setOpen] = useState(false);
  return (
    <button
      className={
        "row " +
        (team.id === "132" ? "bayern " : "") +
        (tracked ? "tracked" : "")
      }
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
      {open && (
        <div className="expanded">
          {team.stats.slice(1).map((x, i) => (
            <div key={i}>
              <small>{statLabels[i + 1]}</small>
              {x}
            </div>
          ))}
        </div>
      )}
    </button>
  );
}
