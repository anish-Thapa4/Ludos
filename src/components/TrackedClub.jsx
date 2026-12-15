import { X } from "lucide-react";
import {
  competitionNames,
  formatPosition,
  date,
  time,
} from "../utils/football.js";
import { Pin, ChevronDown } from "lucide-react";
import { useState } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

export function TrackedClub({ teams, remove }) {
  const [open, setOpen] = useState(false),
    team = teams[0],
    pinned = team.id === "132",
    match = team.next;
  return (
    <div className={"club " + (open ? "open" : "")}>
      <button
        className="flex items-center gap-3 w-full text-left"
        onClick={() => setOpen(!open)}
      >
        <ClubCrest team={team} size={28} />
        <div className="grow">
          <strong>{team.name}</strong>
          {pinned && <Pin className="mobile inline ml-1" size={13} />}
          <small className="mobile">
            {teams
              .map(
                (a) =>
                  (a.i === 4 ? "UCL" : competitionNames[a.i]) +
                  " " +
                  formatPosition(a.stats[0]),
              )
              .join(" · ")}
          </small>
        </div>
        <ChevronDown className="mobile" size={16} />
        {pinned && (
          <small className="desktop badge">
            <Pin size={12} /> Pinned
          </small>
        )}
      </button>
      {!pinned && (
        <button
          className="desktop remove"
          aria-label={"Remove " + team.name}
          onClick={remove}
        >
          <X size={15} />
        </button>
      )}
      <div className="details">
        {teams.map((a) => (
          <div className="flex items-center gap-2" key={a.i}>
            <small className="grow">{competitionNames[a.i]}</small>
            <b>
              {formatPosition(a.stats[0])} · {a.stats[8]} pts
            </b>
            <FormGuide team={a} />
          </div>
        ))}
        {match && (
          <small>
            Next: vs {match.teams.find((x) => x.id !== team.id)?.name} ·{" "}
            {date(match.date)}, {time(match.date)}
          </small>
        )}
        {!pinned && (
          <button className="mobile" onClick={remove}>
            Stop tracking
          </button>
        )}
      </div>
    </div>
  );
}
