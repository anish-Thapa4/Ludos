import { useState } from "react";
import { Segments } from "./Tabs.jsx";
import { Dropdown } from "./Dropdown.jsx";
import { ClubMatches } from "./ClubMatches.jsx";
import { EmptyState, Action } from "@anish-thapa4/forma";
import { Trophy as EmptyIcon, ChevronRight, Pin, X } from "lucide-react";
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
  const [view, setView] = useState("Season");
  const [league, setLeague] = useState(team.leagueIndex);
  const entry = teams.find((t) => t.leagueIndex === league) ?? team;
  const views = ["Stats", "Matches", "Cups"];
  if (feed && !feed.file) views.push("Season");
  const active = views.includes(view) ? view : "Stats";
  const line = next && stakes(data[next.competitionIndex]?.table, next);
  return (
    <div className="club-breakdown">
      <Segments
        label={tr("Details")}
        values={views}
        value={active}
        onChange={setView}
      />
      {active === "Season" ? (
        <section className="club-story">
          {next && (
            <small>
              {next.competition}
              {line && " · " + line}
            </small>
          )}

          <Story team={team} feed={feed} />
        </section>
      ) : active === "Cups" ? (
        <ClubCups
          team={team}
          empty={
            <EmptyState
              icon={<EmptyIcon size={24} />}
              title={tr("No cup ties this season")}
            />
          }
        />
      ) : (
        <section className="club-competition" key={entry.leagueIndex}>
          {teams.length > 1 && (
            <Dropdown
              className="select card"
              label={tr("Competition")}
              value={entry.leagueIndex}
              options={teams.map((t) => ({
                id: t.leagueIndex,
                name: competitionNames[t.leagueIndex],
              }))}
              onChange={setLeague}
            />
          )}
          <div className="club-line">
            <Action
              className="table-link"
              onClick={() => onLeagueSelect(entry.leagueIndex, team.id)}
            >
              <span>
                <b>
                  {teams.length > 1
                    ? tr("Table")
                    : competitionNames[entry.leagueIndex]}
                </b>
                <small>
                  {formatPosition(rank(entry))} · {points(entry)} pts
                </small>
              </span>
              <ChevronRight size={14} />
            </Action>
            <FormGuide team={entry} />
          </div>
          {active === "Stats" ? (
            <StandingDetails team={entry} hour12={hour12} recordOnly />
          ) : (
            <div className="expanded">
              <ClubMatches team={entry} hour12={hour12} compact />
            </div>
          )}
        </section>
      )}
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
    </div>
  );
}
