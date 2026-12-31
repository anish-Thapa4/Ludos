import { ChartColumn, Search as EmptyIcon } from "lucide-react";
// Arrange the competition picker, filtered tables and match panels by viewport.
import { tr } from "../utils/i18n.js";
import "./leagues/layout.css";
import "./leagues/fixtures.css";
import "./leagues/simulator.css";
import "../styles/clubs.css";
import { pending } from "../utils/matchday.mjs";
import { scrollBehavior } from "../utils/motion.js";
import {
  Dropdown,
  Badge,
  Segments,
  Action,
  EmptyState,
  Loading,
} from "@anish-thapa4/forma";
import { lazy, Suspense, useMemo, useLayoutEffect, useState } from "react";
import { competitionNames, matchesSearch } from "../utils/football.js";
import {
  domestic,
  european,
  mls,
  northAmerica,
} from "../data/competitions.mjs";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
const MatchList = lazy(() =>
  import("../components/MatchList.jsx").then((m) => ({ default: m.MatchList })),
);
import { competitionPath } from "../data/routes.mjs";
import { Table, Standings } from "./leagues/Standings.jsx";

const LeagueInsights = lazy(() => import("../components/LeagueInsights.jsx"));

/**
 * Renders the Leagues page with competition pickers, filtered standings, results, and upcoming fixtures.
 * Scrolls a requested `focusClub` into view after navigation from My Clubs or search.
 * @param props
 */
export function Leagues({
  onGame,
  focusClub,
  setFocusClub,
  hour12,
  trackedIds,
  track,
  showStats,
  visibleRows,
  league,
  select,
  picker,
  competition,
  tab,
  setTab,
  query,
  setQuery,
  wide,
}) {
  useLayoutEffect(() => {
    if (!focusClub) return;
    const row = document.getElementById("standing-" + focusClub);
    if (!row) {
      const frame = requestAnimationFrame(() => {
        const target = document.getElementById("standing-" + focusClub);
        if (target) reveal(target);
      });
      return () => cancelAnimationFrame(frame);
    }
    reveal(row);
    function reveal(row) {
      row.scrollIntoView({ block: "center", behavior: scrollBehavior() });
      row.dataset.highlighted = "true";
      window.setTimeout(() => delete row.dataset.highlighted, 3000);
      setFocusClub(null);
    }
  }, [focusClub, setFocusClub]);
  const { table, archived, games, year } = competition;
  const filtered = useMemo(
    () => table.filter((team) => matchesSearch(team, query)),
    [table, query],
  );
  const grouped = !!table[0]?.group;
  const groups = useMemo(
    () => Object.groupBy(filtered, (t) => t.group || ""),
    [filtered],
  );
  const title = competitionNames[league];
  const [insights, setInsights] = useState(
    () =>
      domestic.includes(league) &&
      ["trends", "table"].includes(
        new URLSearchParams(location.search).get("insights"),
      ),
  );
  function closeInsights() {
    setInsights(false);
    const url = new URL(location.href);
    if (url.searchParams.has("insights")) {
      url.searchParams.delete("insights");
      history.replaceState(history.state, "", url);
    }
  }
  const explore = domestic.includes(league) && (
    <Action
      className={"pill text-label shrink-0 " + (wide ? "min-h-9" : "min-h-11")}
      aria-label={tr("League insights")}
      aria-haspopup="dialog"
      onClick={() => setInsights(true)}
    >
      <ChartColumn size={16} />
      {tr("Insights")}
    </Action>
  );
  // Median games played resists postponed fixtures and uneven schedules.
  const played = table.map((t) => Number(t.stats[1])).sort((a, b) => a - b);
  const completed = played[Math.floor((played.length - 1) / 2)];
  const week =
    completed +
    Number(
      games.some(
        (g) =>
          !g.done &&
          (g.state === "live" ||
            new Date(g.date).toDateString() === new Date().toDateString()) &&
          g.teams.every(
            (side) =>
              Number(table.find((t) => t.id === side.id)?.stats[1]) <=
              completed,
          ),
      ),
    );
  const noFixtures = archived || !games.some((game) => pending(game));
  const matches = archived || (wide && noFixtures) ? [1] : [1, 2];
  const tableProps = { hour12, showStats, visibleRows, trackedIds, track };
  return (
    <>
      {wide && (
        <div className="league-tabs">
          <Segments
            shortTooltip
            label={tr("League")}
            values={domestic.map((id) => competitionNames[id])}
            value={domestic.includes(league) ? title : ""}
            onChange={(name) => select(competitionNames.indexOf(name))}
          />
          <div
            className={
              "europe-menu" + (european.includes(league) ? " active" : "")
            }
          >
            <Dropdown
              label="European competitions"
              shortTooltip
              values={european.map((id) => competitionNames[id])}
              value={european.includes(league) ? title : "Europe"}
              onChange={(name) => select(competitionNames.indexOf(name))}
            />
          </div>
          <div
            className={
              "europe-menu other-menu" + (league === mls ? " active" : "")
            }
          >
            <Dropdown
              label={tr("Other leagues")}
              shortTooltip
              values={["MLS"]}
              value={league === mls ? "MLS" : tr("Other leagues")}
              onChange={() => select(mls)}
            />
          </div>
        </div>
      )}
      {!wide && <h1>{tr("Leagues")}</h1>}
      <div className="competition-head">
        <div className="league-title">
          <h1 className={wide ? "" : "sr-only"}>
            {title}
            <span className="sr-only"> {competition.season} standings</span>
          </h1>
          {!wide && <CompetitionSelector league={league} select={select} />}
          {wide && (
            <Badge>
              {table.length} {tr("clubs")}
            </Badge>
          )}
          {wide && !archived && domestic.includes(league) && (
            <Badge>{week ? "Week " + week : "Preseason"}</Badge>
          )}
          {wide && archived && (
            <Badge>{grouped ? tr("Group stage") : tr("Final table")}</Badge>
          )}
        </div>
        {picker}
        {wide && <SearchBox query={query} onChange={setQuery} />}
      </div>
      {!wide && explore && (
        <div className="flex items-center gap-2 tabular-nums">
          <div className="flex grow flex-wrap items-center gap-x-2">
            <Badge>
              {archived
                ? tr("Final table")
                : week
                  ? "Week " + week
                  : "Preseason"}
            </Badge>
            {!archived && <small>Estimated from league fixtures</small>}
          </div>
          {explore}
        </div>
      )}
      {league === mls && (
        <div className="mls-links">
          {northAmerica.map((i) => (
            <a className="pill" key={i} href={competitionPath(i, year, true)}>
              {i === mls ? "MLS Cup Playoffs" : competitionNames[i]}
            </a>
          ))}
        </div>
      )}
      {insights && explore && (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <LeagueInsights
            {...{ onGame, showStats, league }}
            key={league + "-" + year}
            competition={competition}
            title={title}
            trackedIds={trackedIds}
            close={closeInsights}
          />
        </Suspense>
      )}
      {!wide && (
        <Tabs
          className="league-switch"
          items={
            archived ? ["Table", "Results"] : ["Table", "Results", "Fixtures"]
          }
          value={tab}
          onChange={setTab}
        />
      )}
      <div
        key={league + "-" + year}
        className={"league-layout" + (noFixtures ? " past-season" : "")}
      >
        <div
          hidden={!wide && !!tab}
          id="league-table"
          className="min-w-0 scroll-mt-20"
        >
          <Standings
            hour12={hour12}
            focusClub={focusClub}
            competition={competition}
            league={league}
            tab={tab}
            setTab={setTab}
            heading={(action) => (
              <div className="table-heading">
                {wide ? (
                  <h2>
                    {league === mls
                      ? tr("Standings")
                      : grouped
                        ? tr("Group standings")
                        : tr("Standings")}
                  </h2>
                ) : (
                  <SearchBox query={query} onChange={setQuery} />
                )}
                <QualificationLegend
                  table={grouped ? table.slice(0, 4) : table}
                />
                {wide && explore ? (
                  <div className="ml-auto flex items-center gap-2">
                    {explore}
                    {action}
                  </div>
                ) : (
                  action
                )}
              </div>
            )}
          >
            {!filtered.length && (
              <div className="card p-5">
                <EmptyState
                  icon={<EmptyIcon size={24} />}
                  title={tr("No matching teams.")}
                  action={
                    <Action className="pill" onClick={() => setQuery("")}>
                      {tr("Clear search")}
                    </Action>
                  }
                >
                  Try a different club name.
                </EmptyState>
              </div>
            )}
            {Object.entries(groups).map(([group, teams]) => (
              <section key={group}>
                {group && (
                  <h3 className="group-label">
                    <Badge>{group}</Badge>
                  </h3>
                )}
                <Table {...tableProps} teams={teams} />
              </section>
            ))}
          </Standings>
        </div>
        <div className="games">
          {matches
            .filter((i) => wide || tab === i)
            .map((i) => (
              <div key={i}>
                <MatchList
                  onGame={(game) => onGame({ game, index: league })}
                  hour12={hour12}
                  competition={title}
                  games={games}
                  future={i === 2}
                />
              </div>
            ))}
        </div>
      </div>
      {european.includes(league) && (wide || !tab) && (
        <a className="knockout-link" href={competitionPath(league, year, true)}>
          View {title} knockout rounds in Cups <span aria-hidden="true">→</span>
        </a>
      )}
    </>
  );
}
