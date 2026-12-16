import { reducedMotion } from "../utils/motion.js";
import { useLayoutEffect, useRef, useMemo } from "react";
import {
  competitionNames,
  statLabels,
  matchesSearch,
} from "../utils/football.js";

import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";

import { StandingsList } from "../components/StandingsList.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { MatchList } from "../components/MatchList.jsx";
import { Bracket } from "../components/Bracket.jsx";

// Shows standings, results and fixtures for the selected league.
export function Leagues({
  hour12,
  trackedIds,
  track,
  showStats,
  visibleRows,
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
  const previous = useRef(league);
  const panel = useRef(null);
  useLayoutEffect(() => {
    const direction = Math.sign(league - previous.current);
    previous.current = league;
    if (!wide || !direction || reducedMotion()) return;
    const animation = panel.current.animate(
      [
        { opacity: 0.25, transform: "translateX(" + direction * 32 + "px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 320, easing: "cubic-bezier(.18,.84,.24,1)" },
    );
    return () => animation.cancel();
  }, [league, wide]);
  const filtered = useMemo(
    () => competition.table.filter((team) => matchesSearch(team, query)),
    [competition.table, query],
  );
  return (
    <>
      <Tabs
        className="chips league-tabs desktop"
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
      <div ref={panel}>
        <div className={tab ? "desktop" : ""}>
          <div className="heading">
            <div key={league} className="desktop grow">
              <h1>{competitionNames[league]}</h1>
              <small className="mt-1">
                {competition.season} · {competition.table.length} clubs
              </small>
            </div>
            <SearchBox query={query} onChange={setQuery} />
          </div>
          <QualificationLegend
            wide={wide}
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
            <StandingsList
              showStats={showStats}
              key={league}
              teams={filtered}
              visibleRows={visibleRows}
              trackedIds={trackedIds}
              track={track}
            />
          </div>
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
              <div
                key={league + "-" + i}
                className={tab === i ? "" : "desktop"}
              >
                <MatchList
                  hour12={hour12}
                  competition={competitionNames[league]}
                  games={competition.games}
                  future={i === 2}
                />
              </div>
            ))}
        </div>
      </div>
    </>
  );
}
