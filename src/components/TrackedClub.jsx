import { seasonStory, stakes } from "../utils/season.mjs";
import { current, useArchive } from "../data/season.js";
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
import { matchLabel, score, scored } from "../utils/matchday.mjs";
import { competitionNames, formatPosition, date } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";

// Each saved club links directly to its rows in the domestic and European tables.
export function TrackedClub({
  data,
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
  const feed = data[team.leagueIndex];
  const line = next && stakes(data[next.competitionIndex]?.table, next);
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
                {(scored(next) ? score(next) + " · " : "") +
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
      {line && <small>{line}</small>}
      {feed && !feed.file && <Story team={team} feed={feed} />}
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

function Pace({ team, played }) {
  const { feed } = useArchive(team.leagueIndex, current - 1);
  if (!feed?.table.some((t) => t.id === team.id)) return null;
  const { results } = seasonStory(feed.table, feed.games, team.id);
  if (results.length < played) return null;
  const last = results
    .slice(0, played)
    .reduce((sum, r) => sum + (r === "W" ? 3 : r === "D" ? 1 : 0), 0);
  return (
    <small>
      {team.stats[8]} pts vs {last} at this stage last season
    </small>
  );
}

function Story({ team, feed }) {
  const { history, played, streak, deduction, next5Count, next5AvgRank } =
    seasonStory(feed.table, feed.games, team.id);
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Your season</summary>
      <p>
        {played} played{streak && " · streak " + streak}
        {next5Count > 0 &&
          " · next " +
            next5Count +
            " opponents average " +
            formatPosition(next5AvgRank)}
      </p>
      {played > 0 && (
        <>
          <small>Approximate position history</small>
          <svg
            width="100%"
            height="48"
            viewBox={`0 0 ${Math.max(1, played - 1)} ${feed.table.length}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              points={(played === 1 ? [...history, ...history] : history)
                .map((rank, i) => i + "," + (rank - 0.5))
                .join(" ")}
            />
          </svg>
          <span className="sr-only">
            Positions after each game: {history.map(formatPosition).join(", ")}.
          </span>
          {deduction !== 0 && (
            <p>
              <small>
                Position history is approximate (points deductions/tiebreakers
                not shown).
              </small>
            </p>
          )}
          {open && <Pace team={team} played={played} />}
        </>
      )}
    </details>
  );
}
