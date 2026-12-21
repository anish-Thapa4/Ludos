import * as standing from "../data/stats.mjs";
import { ClubCups } from "./ClubCups.jsx";
import { useState } from "react";
import { StandingDetails } from "./StandingDetails.jsx";
import { Disclosure } from "./Disclosure.jsx";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { revealOnEntry } from "../utils/motion.js";
import { CalendarDays, ChevronDown, ChevronRight, Pin, X } from "lucide-react";
import { clubPath } from "../data/routes.mjs";
import { coverage, europeOnly } from "../utils/clubs.js";
import { matchLabel, score } from "../utils/matchday.mjs";
import { competitionNames, formatPosition, date } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Each saved club links directly to its rows in the domestic and European tables.
export function TrackedClub({
  teams,
  remove,
  onLeagueSelect,
  primary,
  makePrimary,
  showSchedule,
  next,
  hour12,
}) {
  const team = teams[0];
  const [details, setDetails] = useState(null);
  const opponent = next?.teams.find((t) => t.id !== team.id);
  return (
    <article
      ref={revealOnEntry}
      className="card favorite p-4"
      data-primary={primary}
    >
      <div className="mb-3 flex items-center gap-3">
        <ClubCrest team={team} size={36} />
        <div className="grow min-w-0">
          <h3 aria-level={2}>
            <a href={clubPath(team)}>{team.name}</a>
          </h3>
          {coverage(team) === europeOnly && <small>{europeOnly}</small>}
          {primary ? (
            <small className="primary-label">
              <Pin size={12} fill="currentColor" /> Primary club
            </small>
          ) : (
            <FormaAction
              className="primary-label"
              aria-label={"Make " + team.name + " primary"}
              tooltip="Feature this club on Home"
              onClick={makePrimary}
            >
              <Pin size={12} /> Make primary
            </FormaAction>
          )}
        </div>
        <FormaAction
          className="circle"
          aria-label={"Remove " + team.name}
          onClick={remove}
        >
          <X size={16} />
        </FormaAction>
      </div>
      <FormaAction className="next-for-club" onClick={showSchedule}>
        <span className="sr-only">Show schedule for {team.name}</span>
        <CalendarDays size={17} />
        <span>
          {opponent ? (
            <>
              <small>
                {next.competition} · {date(next.date)} ·{" "}
                {(next.state === "live" ? score(next) + " · " : "") +
                  matchLabel(next, hour12)}
              </small>
              {next.teams[0].id === team.id ? "Home vs " : "Away at "}
              {opponent.name}
            </>
          ) : (
            "No upcoming fixtures scheduled"
          )}
        </span>
        <ChevronRight size={15} />
      </FormaAction>
      {teams.map((entry) => {
        const index = entry.leagueIndex;
        const title = competitionNames[index];
        const open = details === index;
        return (
          <div key={index} className="club-competition">
            <div className="club-line">
              <FormaAction
                className="table-link"
                tooltip={"Open " + title + " table"}
                onClick={() => onLeagueSelect(index, team.id)}
              >
                <span>
                  <b>{title}</b>
                  <small>
                    {formatPosition(standing.rank(entry))} ·{" "}
                    {standing.points(entry)} pts
                  </small>
                </span>
                <ChevronRight size={14} />
              </FormaAction>
              <FormaAction
                className="detail-toggle"
                aria-expanded={open}
                tooltip={open ? "Hide details" : "Show details"}
                onClick={() => setDetails(open ? null : index)}
              >
                <span className="sr-only">
                  {team.name} {title} details
                </span>
                <FormGuide team={entry} />
                <ChevronDown size={17} />
              </FormaAction>
            </div>
            <Disclosure open={open}>
              <StandingDetails team={entry} hour12={hour12} />
            </Disclosure>
          </div>
        );
      })}
      <ClubCups team={team} />
    </article>
  );
}
