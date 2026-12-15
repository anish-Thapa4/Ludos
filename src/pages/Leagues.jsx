import { TablePagination } from "../components/TablePagination.jsx";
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
  track,
  pageSize,
  tablePage,
  setTablePage,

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
  const filtered = competition.table.filter((team) =>
    matchesSearch(team, query),
  );
  const page = pageSize
    ? Math.max(
        0,
        Math.min(tablePage, Math.ceil(filtered.length / pageSize) - 1),
      )
    : 0;
  const visible = pageSize
    ? filtered.slice(page * pageSize, (page + 1) * pageSize)
    : filtered;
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
          sub={competition.season + " · " + competition.table.length + " clubs"}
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
          <div className="desktop grow">
            <h1>{competitionNames[league]}</h1>
            <small className="mt-1">
              {competition.season} · {competition.table.length} clubs
            </small>
          </div>
          <SearchBox
            query={query}
            onChange={(value) => {
              setQuery(value);
              setTablePage(0);
            }}
          />
        </div>
        <QualificationLegend
          table={competition.table}
          tracked={competition.table.some((team) =>
            trackedIds.includes(team.id),
          )}
        />
        <div id="league-table" className="card scroll-mt-20">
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
          {visible.map((team) => (
            <StandingsRow
              key={league + "-" + team.id}
              team={team}
              track={track}
              tracked={trackedIds.includes(team.id)}
            />
          ))}
          {!filtered.length && <p>No matching teams.</p>}
        </div>

        <TablePagination
          page={page}
          size={pageSize}
          total={filtered.length}
          onChange={setTablePage}
        />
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
