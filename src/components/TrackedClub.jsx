import { trackEvent } from "../utils/appEvents.js";
import { lazy, Suspense, useState } from "react";
import { Loading, Action } from "@anish-thapa4/forma";
import { ChevronDown, ChevronRight, Pin } from "lucide-react";
import { tr } from "../utils/i18n.js";
import { revealOnEntry } from "../utils/motion.js";
import { clubPath } from "../data/routes.mjs";
import { matchLabel, score, scored } from "../utils/matchday.mjs";
import { competitionNames, formatPosition, date } from "../utils/football.js";
import { rank, points } from "../data/stats.mjs";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";
import { Disclosure } from "./Disclosure.jsx";

const ClubDetails = lazy(() => import("./ClubDetails.jsx"));

export function TrackedClub({
  teams,
  primary,
  next,
  hour12,
  showSchedule,
  ...actions
}) {
  const team = teams[0];
  const [open, setOpen] = useState(false);
  const opponent = next?.teams.find((t) => t.id !== team.id);
  return (
    <article
      ref={revealOnEntry}
      className="card favorite"
      data-primary={primary}
    >
      <div className="club-heading">
        <ClubCrest team={team} size={36} />
        <div className="grow min-w-0">
          <h2>
            <a href={clubPath(team)}>{team.name}</a>
            {primary && (
              <Pin
                size={13}
                fill="currentColor"
                aria-label={tr("Primary club")}
              />
            )}
          </h2>
          <div className="club-position">
            <small>
              {competitionNames[team.leagueIndex]} ·{" "}
              {formatPosition(rank(team))} · {points(team)} pts
            </small>
            <FormGuide team={team} />
          </div>
        </div>
        <Action
          className="detail-toggle"
          aria-expanded={open}
          aria-label={team.name + " " + tr("Details")}
          onClick={() => {
            if (!open) trackEvent("club_details");
            setOpen(!open);
          }}
        >
          {tr("Details")} <ChevronDown size={15} />
        </Action>
      </div>
      <div className="club-outlook">
        <Action className="next-for-club" onClick={showSchedule}>
          <span className="sr-only">Show schedule for {team.name} </span>
          {opponent ? (
            <>
              <ClubCrest team={opponent} size={22} />
              <span>
                {next.teams[0].id === team.id ? tr("Home vs") : tr("Away at")}{" "}
                {opponent.name}
                <small>
                  {date(next.date)} · {scored(next) && score(next) + " · "}
                  {matchLabel(next, hour12)}
                </small>
              </span>
            </>
          ) : (
            tr("No upcoming fixtures scheduled.")
          )}
          <ChevronRight size={14} />
        </Action>
      </div>
      <Disclosure open={open}>
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <ClubDetails {...{ teams, primary, next, hour12, ...actions }} />
        </Suspense>
      </Disclosure>
    </article>
  );
}
