import { Fragment } from "react";
import {
  competitionNames,
  formatPosition,
  date,
  time,
} from "../utils/football.js";
import { Pin, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Links each of a tracked club’s standings to its competition table.
export function TrackedClub({ teams, remove, onLeagueSelect }) {
  const [open, setOpen] = useState(false),
    team = teams[0],
    pinned = team.id === "132",
    match = team.next;
  return (
    <div className={"club " + (open ? "open" : "")}>
      <div className="flex items-center gap-3">
        <ClubCrest team={team} size={28} />
        <div className="min-w-0 grow">
          <button
            className="mobile flex w-full items-center text-left"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <strong>{team.name}</strong>
            {pinned && <Pin className="ml-1" size={13} />}
            <ChevronDown
              className={open ? "ml-auto rotate-180" : "ml-auto"}
              size={16}
            />
          </button>
          <strong className="desktop">{team.name}</strong>
          <small className="mobile">
            {teams.map((entry, index) => (
              <Fragment key={entry.leagueIndex}>
                {index > 0 && " · "}
                <button
                  className="hover:underline focus-visible:underline"
                  onClick={() => onLeagueSelect(entry.leagueIndex, team.id)}
                >
                  {entry.leagueIndex === 4
                    ? "UCL"
                    : competitionNames[entry.leagueIndex]}{" "}
                  {formatPosition(entry.stats[0])}
                </button>
              </Fragment>
            ))}
          </small>
        </div>
        {pinned && (
          <small className="desktop badge">
            <Pin size={12} /> Pinned
          </small>
        )}
      </div>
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
        {teams.map((entry) => (
          <button
            onClick={() => onLeagueSelect(entry.leagueIndex, team.id)}
            className="group flex w-full items-center gap-2 text-left"
            key={entry.leagueIndex}
          >
            <small className="grow group-hover:underline">
              {competitionNames[entry.leagueIndex]}
            </small>
            <b>
              {formatPosition(entry.stats[0])} · {entry.stats[8]} pts
            </b>
            <FormGuide team={entry} />
          </button>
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
