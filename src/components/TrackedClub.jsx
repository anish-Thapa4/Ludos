import { Action as FormaAction } from "@anish-thapa4/forma";
import { revealOnEntry } from "../utils/motion.js";
import { ChevronRight, X } from "lucide-react";
import { competitionNames, formatPosition } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Each saved club links directly to its rows in the domestic and European tables.
export function TrackedClub({ teams, remove, onLeagueSelect }) {
  const team = teams[0];
  return (
    <article ref={revealOnEntry} className="card favorite p-4">
      <div className="mb-3 flex items-center gap-3">
        <ClubCrest team={team} size={36} />
        <h3 className="grow">{team.name}</h3>
        <FormaAction
          className="circle"
          aria-label={"Remove " + team.name}
          onClick={remove}
        >
          <X size={16} />
        </FormaAction>
      </div>
      {teams.map((entry) => (
        <FormaAction
          tooltip={competitionNames[entry.leagueIndex]}
          key={entry.leagueIndex}
          className="flex w-full items-center gap-2 border-t border-line py-3 text-left last:pb-0"
          onClick={() => onLeagueSelect(entry.leagueIndex, team.id)}
        >
          <span className="grow">
            <b>{competitionNames[entry.leagueIndex]}</b>
            <small>
              {formatPosition(entry.stats[0])} · {entry.stats[8]} pts
            </small>
          </span>
          <FormGuide team={entry} />
          <ChevronRight size={15} className="text-muted" />
        </FormaAction>
      ))}
    </article>
  );
}
