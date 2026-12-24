import { tr } from "../utils/i18n.js";
import { nextRound } from "../utils/season/standings.mjs";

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
} from "@anish-thapa4/forma";
import { ChevronsUpDown, Shuffle, ChevronUp } from "lucide-react";
import {
  useRef,
  lazy,
  Suspense,
  useMemo,
  useState,
  useLayoutEffect,
} from "react";
import {
  competitionNames,
  statLabels,
  statDefinitions,
  matchesSearch,
} from "../utils/football.js";
import { codes, domestic, european } from "../data/competitions.mjs";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";
import { StandingsList } from "../components/StandingsList.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { MatchList } from "../components/MatchList.jsx";
import { competitionPath } from "../data/routes.mjs";

function Table({ teams, visibleRows, ...props }) {
  const [expanded, expand] = useState(false);
  const limited = visibleRows > 0 && teams.length > visibleRows;
  return (
    <div className="card standings-card">
      <div role="table" aria-label={teams[0].group || "League standings"}>
        <div className="columns labels" role="row">
          <span role="columnheader" aria-label={tr("Position")}>
            #
          </span>
          <span role="columnheader">{tr("Team")}</span>
          {statLabels.slice(1, 8).map((f, i) => (
            <span
              role="columnheader"
              aria-label={f + " · " + statDefinitions[i + 1]}
              title={statDefinitions[i + 1]}
              className={i === 0 || i === 6 ? "key-stat" : "desktop"}
              key={f}
            >
              {f}
            </span>
          ))}
          <span role="columnheader">Pts</span>
          <span role="columnheader" className="desktop form-column">
            {tr("Form")}
          </span>
        </div>
        <StandingsList
          {...props}
          teams={teams}
          visibleRows={expanded ? 0 : visibleRows}
        />
      </div>
      {limited && (
        <Action
          className="expand-table"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? <ChevronUp size={15} /> : <ChevronsUpDown size={15} />}
          {expanded
            ? tr("Show fewer clubs")
            : tr("Show all") + " " + teams.length + " " + tr("clubs")}
        </Action>
      )}
    </div>
  );
}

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
    document
      .getElementById("standing-" + focusClub)
      ?.scrollIntoView({ block: "center", behavior: scrollBehavior() });
    setFocusClub(null);
  }, [focusClub, setFocusClub]);
  const { table, archived, games, year } = competition;
  const filtered = useMemo(
    () => table.filter((team) => matchesSearch(team, query)),
    [table, query],
  );
  const grouped = !!table[0].group;
  const groups = useMemo(
    () => Object.groupBy(filtered, (t) => t.group || ""),
    [filtered],
  );
  const title = competitionNames[league];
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
        </div>
      )}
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
          {wide && archived && (
            <Badge>{grouped ? tr("Group stage") : tr("Final table")}</Badge>
          )}
        </div>
        {picker}
        {wide && <SearchBox query={query} onChange={setQuery} />}
      </div>
      {!wide && (
        <Tabs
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
            competition={competition}
            league={league}
            tab={tab}
            setTab={setTab}
            heading={(action) => (
              <div className="table-heading">
                {wide ? (
                  <h2>{grouped ? tr("Group standings") : tr("Standings")}</h2>
                ) : (
                  <SearchBox query={query} onChange={setQuery} />
                )}
                <QualificationLegend
                  table={grouped ? table.slice(0, 4) : table}
                />
                {action}
              </div>
            )}
          >
            {!filtered.length && (
              <div className="card p-5">
                <EmptyState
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

const RoundPanel = lazy(() => import("../components/RoundPanel.jsx"));
function Standings({ competition, league, heading, children, tab, setTab }) {
  if (!domestic.includes(league) || competition.archived || competition.file)
    return (
      <>
        {heading(null)}
        {children}
      </>
    );
  const fixtures = nextRound(competition.games);
  if (!fixtures.length)
    return (
      <>
        {heading(null)}
        {children}
      </>
    );
  return (
    <Simulator
      key={fixtures.map((g) => g.teams.map((t) => t.id).join("-")).join(",")}
      {...{ fixtures, competition, league, heading, tab, setTab }}
    >
      {children}
    </Simulator>
  );
}

function Simulator({
  competition,
  league,
  fixtures,
  heading,
  children,
  tab,
  setTab,
}) {
  const code = codes[league];
  const [open, toggle] = useState(false);
  const [picks, setPicks] = useState({});
  const counted = useRef(false);

  useLayoutEffect(() => {
    const url = new URL(location.href);
    const sim = url.searchParams.get("sim");
    if (!sim?.startsWith(code + ":")) return;
    const values = sim.slice(code.length + 1);
    if (values.length !== fixtures.length || !/^[HDA-]+$/.test(values)) return;
    setPicks(
      Object.fromEntries([...values].map((v, i) => [i, v === "-" ? null : v])),
    );
    toggle(true);
    if (tab) setTab(0);
    url.searchParams.delete("sim");
    history.replaceState(history.state, "", url);
  }, [code, fixtures.length, tab, setTab]);
  const path =
    competitionPath(league, competition.year) +
    "?sim=" +
    code +
    ":" +
    fixtures.map((_, i) => picks[i] || "-").join("");
  const action = (
    <Action
      className={"pill simulate" + (open ? " on" : "")}
      aria-label={open ? tr("Back to standings") : tr("Simulate next round")}
      tooltip={open ? tr("Back to standings") : tr("Simulate next round")}
      aria-expanded={open}
      onClick={() => toggle(!open)}
    >
      <Shuffle size={16} />
      <span>{open ? tr("Back to standings") : tr("Simulate next round")}</span>
    </Action>
  );
  return (
    <>
      {open ? action : heading(action)}
      {open ? (
        <Suspense fallback={<small>{tr("Loading fixtures…")}</small>}>
          <RoundPanel
            {...{ competition, fixtures, picks, setPicks, path, counted }}
          />
        </Suspense>
      ) : (
        children
      )}
    </>
  );
}
