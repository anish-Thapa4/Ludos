// Table expansion and the optional next-round simulator share the same heading.
import { tr } from "../../utils/i18n.js";
import { nextRound, scheduled } from "../../utils/season/standings.mjs";
import { Loading, Action } from "@anish-thapa4/forma";
import { ChevronsUpDown, Shuffle, ChevronUp } from "lucide-react";
import { useRef, lazy, Suspense, useState, useLayoutEffect } from "react";
import { statLabels, statDefinitions } from "../../utils/football.js";
import { codes, domestic } from "../../data/competitions.mjs";
import { StandingsList } from "../../components/StandingsList.jsx";
import { competitionPath } from "../../data/routes.mjs";

/**
 * Renders the standings table card with column headers, optional row cap, and show-all toggle.
 * @param props
 */
export function Table({ teams, visibleRows, ...props }) {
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

const RoundPanel = lazy(() => import("../../components/RoundPanel.jsx"));
/**
 * Wraps the league standings content and mounts the next-round simulator when a live domestic round is available.
 * @param props
 */
export function Standings({
  focusClub,
  competition,
  league,
  heading,
  children,
  tab,
  setTab,
}) {
  const canSimulate =
    domestic.includes(league) && !competition.archived && !competition.file;
  const fixtures = canSimulate ? nextRound(competition.games) : [];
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
      {...{ fixtures, competition, league, heading, tab, setTab, focusClub }}
    >
      {children}
    </Simulator>
  );
}

/**
 * Owns simulator toggle state and picks, hydrating shared `?sim=` query links before stripping them from the URL.
 * @param props
 */
function Simulator({
  focusClub,
  competition,
  league,
  fixtures: next,
  heading,
  children,
  tab,
  setTab,
}) {
  const code = codes[league];
  const weeks = Object.groupBy(competition.games.filter(scheduled), (game) => {
    const monday = new Date(game.date);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return monday.toISOString().slice(0, 10);
  });
  const [week, changeWeek] = useState(() => {
    const requested = new URLSearchParams(location.search).get("week");
    return Object.hasOwn(weeks, requested) ? requested : "next";
  });
  const fixtures = weeks[week] ?? next;
  const [open, toggle] = useState(false);
  const [picks, setPicks] = useState({});
  const counted = useRef(false);

  useLayoutEffect(() => {
    if (focusClub) toggle(false);
  }, [focusClub]);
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
    url.searchParams.delete("week");
    history.replaceState(history.state, "", url);
  }, [code, fixtures.length, tab, setTab]);
  const path =
    competitionPath(league, competition.year) +
    "?sim=" +
    code +
    ":" +
    fixtures.map((_, i) => picks[i] || "-").join("") +
    (week === "next" ? "" : "&week=" + week);
  const action = (
    <Action
      className={"pill simulate" + (open ? " on" : "")}
      aria-label={open ? tr("Back to standings") : tr("Simulate next round")}
      tooltip={open ? tr("Back to standings") : tr("Simulate next round")}
      aria-expanded={open}
      onClick={() => toggle(!open)}
    >
      <Shuffle size={16} />
      {open ? (
        tr("Back to standings")
      ) : (
        <>
          <span className="desktop">{tr("Simulate next round")}</span>
          <span className="mobile">{tr("Simulate")}</span>
        </>
      )}
    </Action>
  );
  return (
    <>
      {open ? action : heading(action)}
      {open ? (
        <Suspense fallback={<Loading label={tr("Loading fixtures…")} />}>
          <RoundPanel
            week={week}
            weeks={Object.keys(weeks).sort()}
            selectWeek={(value) => {
              changeWeek(value);
              setPicks({});
            }}
            {...{ competition, fixtures, picks, setPicks, path, counted }}
          />
        </Suspense>
      ) : (
        children
      )}
    </>
  );
}
