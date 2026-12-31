// Table expansion and the optional next-round simulator share the same heading.
import { useStored } from "../../utils/useStored.js";
import {
  eventKey as key,
  cleanOutcomes,
} from "../../utils/season/scenarioStorage.mjs";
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
  hour12,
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
  // A cached feed can still mark yesterday's games as scheduled.
  const now = Date.now();
  const games = canSimulate
    ? competition.games.filter((g) => scheduled(g) && Date.parse(g.date) > now)
    : [];
  const fixtures = nextRound(games);
  if (!fixtures.length)
    return (
      <>
        {heading(null)}
        {children}
      </>
    );
  return (
    <Simulator
      key={league + "-" + competition.year}
      {...{
        fixtures,
        games,
        competition,
        hour12,
        league,
        heading,
        tab,
        setTab,
        focusClub,
      }}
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
  hour12,
  focusClub,
  competition,
  league,
  fixtures: next,
  games,
  heading,
  children,
  tab,
  setTab,
}) {
  const code = codes[league];
  const weeks = Object.groupBy(games, (game) => {
    const monday = new Date(game.date);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return monday.toISOString().slice(0, 10);
  });
  const [requestedWeek, changeWeek] = useState(() => {
    const requested = new URLSearchParams(location.search).get("week");
    return Object.hasOwn(weeks, requested) ? requested : "next";
  });
  const week = weeks[requestedWeek] ? requestedWeek : "next";
  const fixtures = weeks[week] ?? next;
  const [open, toggle] = useState(false);
  // Store by fixture so the same match survives changes of week and
  // order. Shared links continue to encode the visible order.
  const storageKey = "sim." + competition.year + "." + code;
  const [record, store] = useStored(storageKey, {});
  const saved = cleanOutcomes(record);
  const [shared, preview] = useState(null);
  const picks = Object.fromEntries(
    fixtures.map((g, i) => [i, (shared ?? saved)[key(g)]]),
  );
  function setPicks(values) {
    const next = { ...saved };
    fixtures.forEach((g, i) => {
      if (values[i]) next[key(g)] = values[i];
      else delete next[key(g)];
    });
    store(next);
  }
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
    // A URL can preview a round but cannot overwrite the recipient's own outcomes.
    preview(
      Object.fromEntries(
        fixtures.map((g, i) => [key(g), values[i] === "-" ? null : values[i]]),
      ),
    );
    toggle(true);
    if (tab) setTab(0);
    url.searchParams.delete("sim");
    url.searchParams.delete("week");
    history.replaceState(history.state, "", url);
  }, [code, fixtures, tab, setTab]);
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
            weeks={weeks}
            next={next}
            hour12={hour12}
            selectWeek={changeWeek}
            shared={!!shared}
            finishPreview={(accept) => {
              if (accept) setPicks(picks);
              preview(null);
            }}
            {...{
              competition,
              fixtures,
              picks,
              setPicks,
              path,
              counted,
              saved,
              store,
            }}
          />
        </Suspense>
      ) : (
        children
      )}
    </>
  );
}
