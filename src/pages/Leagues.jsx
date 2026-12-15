import {
  competitionNames,
  statLabels,
  matchesSearch,
} from "../utils/football.js";
import { Plus } from "lucide-react";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";
import { TrackedClub } from "../components/TrackedClub.jsx";
import { StandingsRow } from "../components/StandingsRow.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { MatchList } from "../components/MatchList.jsx";
import { Bracket } from "../components/Bracket.jsx";

// Combines tracked clubs, the selected table and its match schedule.
export function Leagues({
  trackedIds,
  clubs,
  track,
  league,
  select,
  setModal,
  competition,
  tab,
  setTab,
  query,
  setQuery,
  wide,
}) {
  function showClubInLeague(leagueIndex, clubId) {
    select(leagueIndex);
    requestAnimationFrame(() => {
      document.getElementById("standing-" + clubId)?.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }

  return (
    <>
      <div className="flex justify-between items-center mb-3">
        <h3>My clubs</h3>
        <button className="pill" onClick={() => setModal("Track a club")}>
          <Plus size={15} /> Track a club
        </button>
      </div>
      <div className="clubs">
        {trackedIds.map(
          (id) =>
            clubs[id] && (
              <TrackedClub
                key={id}
                teams={clubs[id]}
                onLeagueSelect={showClubInLeague}
                remove={() => track(id)}
              />
            ),
        )}
      </div>
      <Tabs
        className="chips desktop"
        items={competitionNames.slice(0, 5)}
        value={league}
        onChange={select}
      />
      <div className="mobile">
        <CompetitionSelector
          title={competitionNames[league]}
          sub={competition.season}
          click={() => setModal("Choose a league")}
        />
      </div>{" "}
      <Tabs
        className="mobile"
        items={["Table", "Results", "Fixtures"]}
        value={tab}
        onChange={setTab}
      />
      <div className={tab ? "desktop" : ""}>
        <div className="heading">
          <h1 className="desktop">{competitionNames[league]}</h1>
          <small className="desktop grow">{competition.season}</small>
          <SearchBox query={query} onChange={setQuery} />
        </div>
        <div className="card">
          <div className="columns labels">
            <span>#</span>
            <span>Team</span>
            {statLabels.slice(1, 8).map((f) => (
              <span className="desktop" key={f}>
                {f}
              </span>
            ))}
            <span>Pts</span>
            <span className="desktop">Form</span>
          </div>
          {competition.table
            .filter((team) => matchesSearch(team, query))
            .map((team) => (
              <StandingsRow
                key={league + "-" + team.id}
                team={team}
                tracked={trackedIds.includes(team.id) && team.id !== "132"}
              />
            ))}
          {!competition.table.some((team) => matchesSearch(team, query)) && (
            <p>No matching teams.</p>
          )}
        </div>
        <QualificationLegend table={competition.table} />
        {league === 4 && (
          <>
            <h2>Champions League knockout</h2>
            <Bracket competition={competition} isChampionsLeague />
          </>
        )}
      </div>
      <div className="games">
        {[1, 2]
          .filter((i) => wide || tab === i)
          .map((i) => (
            <div key={i} className={tab === i ? "" : "desktop"}>
              <MatchList games={competition.games} future={i === 2} />
            </div>
          ))}
      </div>
    </>
  );
}
