import { Action } from "@anish-thapa4/forma";
import { ChevronRight, Pin, X } from "lucide-react";
import { competitionNames, formatPosition } from "../utils/football.js";
import { rank, points } from "../data/stats.mjs";
import { tr } from "../utils/i18n.js";
import { stakes } from "../utils/season/standings.mjs";
import { ClubCups } from "./ClubCups.jsx";
import { StandingDetails } from "./StandingDetails.jsx";
import { FormGuide } from "./FormGuide.jsx";
import Story from "./Story.jsx";

export default function ClubDetails({
  teams,
  primary,
  next,
  hour12,
  data,
  onLeagueSelect,
  makePrimary,
  remove,
}) {
  const team = teams[0],
    feed = data[team.leagueIndex];
  const line = next && stakes(data[next.competitionIndex]?.table, next);
  return (
    <div className="club-breakdown">
      <div className="club-actions">
        {!primary && (
          <Action
            className="pill"
            onClick={makePrimary}
            aria-label={"Make " + team.name + " primary"}
          >
            <Pin size={14} />
            {tr("Make primary")}
          </Action>
        )}
        <Action
          className="pill"
          onClick={remove}
          aria-label={"Remove " + team.name}
        >
          <X size={14} />
          {tr("Remove from My Clubs")}
        </Action>
      </div>
      {next && (
        <small>
          {next.competition}
          {line && " · " + line}
        </small>
      )}
      {feed && !feed.file && (
        <section className="club-story">
          <h3>{tr("Your season")}</h3>
          <Story team={team} feed={feed} />
        </section>
      )}
      <ClubCups team={team} />
      {teams.map((entry) => (
        <section className="club-competition" key={entry.leagueIndex}>
          <div className="club-line">
            <Action
              className="table-link"
              onClick={() => onLeagueSelect(entry.leagueIndex, team.id)}
            >
              <span>
                <b>{competitionNames[entry.leagueIndex]}</b>
                <small>
                  {formatPosition(rank(entry))} · {points(entry)} pts
                </small>
              </span>
              <ChevronRight size={14} />
            </Action>
            <FormGuide team={entry} />
          </div>
          <StandingDetails team={entry} hour12={hour12} />
        </section>
      ))}
    </div>
  );
}
