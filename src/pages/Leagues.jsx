import {
  competitionNames,
  statLabels,
  matchesSearch,
} from "../utils/football.js";

import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";

import { StandingsRow } from "../components/StandingsRow.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { MatchList } from "../components/MatchList.jsx";
import { Bracket } from "../components/Bracket.jsx";

// Shows standings, results and fixtures for the selected league.
export function Leagues({
  trackedIds,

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
  return (
    <>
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
                tracked={trackedIds.includes(team.id)}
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
