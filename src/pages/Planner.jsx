const internationalCodes = [
  "nations-2027",
  "euro-2028",
  "world-2026",
  "qualifiers-2026",
];
import { useNations } from "./international/useNations.js";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Action, EmptyState, Loading } from "@anish-thapa4/forma";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { Dropdown } from "../components/Dropdown.jsx";
import { SearchBox } from "../components/SearchBox.jsx";
import { Share } from "../components/Season.jsx";
import { Segments } from "../components/Tabs.jsx";
import { useStars } from "../components/useStars.jsx";
import { codes, competitionNames, leagues } from "../data/competitions.mjs";
import { current } from "../data/season.js";
import { date, matchesSearch } from "../utils/football.js";
import { tr } from "../utils/i18n.js";
import { gameKey, scheduleFor, inWindow } from "../utils/matchday.mjs";
import { fixtureMeta } from "../utils/season/predictions.mjs";

import Fixture from "./planner/Fixture.jsx";
import { MatchCalendar } from "./planner/MatchCalendar.jsx";
import {
  closestDay,
  dayKey,
  noon,
  overlaps,
  readPlan,
} from "./planner/schedule.mjs";
import "./planner/layout.css";

import { useStored } from "../utils/useStored.js";
import { favourites } from "./home/dashboard.mjs";
const Brief = lazy(() => import("./planner/Brief.jsx"));
const states = {
  live: "Live",
  scheduled: "Upcoming",
  final: "Results",
  changed: "Schedule changes",
};
const Watchlist = lazy(() => import("./planner/Watchlist.jsx"));
const competitions = [
  { id: -1, name: "All competitions" },
  { id: -3, name: "Nations League" },
  { id: -4, name: "EURO 2028" },
  { id: -5, name: "World Cup" },
  { id: -6, name: "World Cup qualifiers" },
  ...[
    ...leagues,
    ...codes.map((_, i) => i).filter((i) => !leagues.includes(i)),
  ].map((id) => ({ id, name: competitionNames[id] })),
];

export default function Planner({ data, saved, wide, hour12, now }) {
  const { followed } = useNations();
  const savedTeams = useMemo(() => [...saved, ...followed], [saved, followed]);
  const [feeds, setFeeds] = useState([]);
  const language = document.documentElement.lang;
  useEffect(() => {
    let active = true;
    import("./international/schedule.js")
      .then(({ nationalFeeds }) => {
        if (active) setFeeds(nationalFeeds());
      })
      .catch(() => {
        if (active) setFeeds(null);
      });
    return () => {
      active = false;
    };
  }, [language]);
  const [link] = useState(() => readPlan(location.search, current));
  const [requestedScope, setScope] = useState(
    link.starred ? "Starred" : link.mine ? "My Clubs" : "All matches",
  );
  const [selectedLeague, setCompetition] = useState(link.competition);
  const [rawPinned] = useStored("favouriteCompetitions");
  const pins = useMemo(() => favourites(rawPinned), [rawPinned]);
  const scope =
    requestedScope === "My Clubs" && !savedTeams.length
      ? "All matches"
      : requestedScope;
  const competition =
    selectedLeague === -2 && !pins.length ? -1 : selectedLeague;
  const [brief, showBrief] = useState(false);
  const [status, filter] = useState(() => {
    const value = new URLSearchParams(location.search).get("status");
    return Object.hasOwn(states, value) ? value : "";
  });
  const [query, search] = useState("");
  const [selected, select] = useState(link.day);
  // Preserve explicit choices on reload without storing searches or club IDs.
  useEffect(() => {
    if (history.state?.popup) return;
    const url = new URL(location.href);
    const params = url.searchParams;
    if (selected) params.set("day", selected);
    else params.delete("day");
    if (competition >= 0 || competition <= -3)
      params.set(
        "competition",
        codes[competition] ?? internationalCodes[-competition - 3],
      );
    else params.delete("competition");
    if (status) params.set("status", status);
    else params.delete("status");
    if (scope === "Starred") params.set("view", "starred");
    else if (scope === "My Clubs") params.set("view", "mine");
    else params.delete("view");
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
  }, [selected, competition, scope, status, feeds]);
  const [hidden, mask] = useStored("view.hidePlannerScores", false);
  const hide = hidden === true;
  const stars = useStars(data);
  const today = dayKey(now);
  const games = useMemo(
    () =>
      [
        ...scheduleFor(data, null, true),
        ...(feeds ?? []).flatMap((f) => f.games),
      ].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
    [data, feeds],
  );
  const byDay = useMemo(
    () =>
      Object.groupBy(
        games.filter(
          (g) =>
            (competition === -1 ||
              competition === g.competitionIndex ||
              (competition === -2 &&
                pins.includes(codes[g.competitionIndex]))) &&
            (!status ||
              (status === "changed"
                ? ["postponed", "suspended"].includes(g.state) || g.timeTBD
                : g.state === status &&
                  (status !== "live" || inWindow(g, now)) &&
                  (status !== "scheduled" || Date.parse(g.date) > now))) &&
            (scope !== "My Clubs" ||
              g.teams.some((t) => savedTeams.includes(t.id))) &&
            (!query.trim() || g.teams.some((t) => matchesSearch(t, query))),
        ),
        (g) => dayKey(g.date),
      ),
    [competition, scope, savedTeams, query, games, status, pins, now],
  );
  const days = Object.keys(byDay).sort();
  const day = selected ?? closestDay(days, today);
  const before = days.findLast((d) => d < day);
  const after = days.find((d) => d > day);
  const visible = byDay[day] ?? [];
  const groups = Object.groupBy(visible, (g) => g.competition);
  const watched = stars.sorted.map((s) => s.game).filter(Boolean);
  const clashes = overlaps(watched, now);
  const path =
    "planner/?day=" +
    day +
    (competition === -1 || competition === -2
      ? ""
      : "&competition=" +
        (codes[competition] ?? internationalCodes[-competition - 3])) +
    (status ? "&status=" + status : "");
  function renderGame(game) {
    const key = gameKey(game);
    const savedItem = stars.sorted.find(
      (s) => s.game && gameKey(s.game) === key,
    )?.item;
    const item =
      savedItem ??
      (!game.done &&
        (!game.national || game.teams.every((t) => /^[A-Z]{3}$/.test(t.id))) &&
        Date.parse(game.date) > now &&
        fixtureMeta(
          game.national
            ? feeds[-game.competitionIndex - 3]
            : data[game.competitionIndex],
          game,
        ));
    return (
      <Fixture
        key={key + hide}
        game={game}
        hide={hide}
        clash={clashes.has(key)}
        star={stars.starButton(
          item,
          game.teams.map((t) => t.name).join(" vs "),
        )}
        hour12={hour12}
      />
    );
  }
  function reset() {
    setScope("All matches");
    setCompetition(-1);
    filter("");
    select(null);
    search("");
  }
  const MaskIcon = hide ? EyeOff : Eye;
  return (
    <article className="planner">
      <header className="plan-head">
        <h1>{tr("Match planner")}</h1>
        <Action
          className="pill"
          aria-pressed={hide}
          onClick={() => mask(!hide)}
        >
          <MaskIcon size={16} />
          {tr("Hide scores")}
        </Action>
      </header>
      <Segments
        label={tr("Match planner")}
        shortTooltip
        values={[
          "All matches",
          ...(savedTeams.length ? ["My Clubs"] : []),
          "Starred",
        ]}
        value={scope}
        onChange={(value) => {
          setScope(value);
          if (value === "My Clubs" || scope === "My Clubs") select(null);
        }}
      />
      {scope === "Starred" ? (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <Watchlist {...{ stars, now, renderGame, clashes }} exit={reset} />
        </Suspense>
      ) : (
        <div className="plan-columns">
          <div className="plan-filters">
            {followed.length > 0 && (
              <a className="pill" href="./my-clubs/?view=nations">
                {tr("National teams")} · {followed.length}
              </a>
            )}
            <MatchCalendar {...{ day, today, select, days, byDay, wide }} />
            <div className="plan-search">
              <Dropdown
                label="Competition"
                options={
                  pins.length
                    ? [
                        competitions[0],
                        { id: -2, name: "Favourite competitions" },
                        ...competitions.slice(1),
                      ]
                    : competitions
                }
                value={competition}
                onChange={(value) => {
                  setCompetition(value);
                  select(null);
                }}
              />
              <Dropdown
                label="Match status"
                options={[
                  { id: "", name: "All statuses" },
                  ...Object.entries(states).map(([id, name]) => ({ id, name })),
                ]}
                value={status}
                onChange={(v) => {
                  filter(v);
                  select(null);
                }}
              />
              <SearchBox
                query={query}
                onChange={(value) => {
                  search(value);
                  select(null);
                }}
              />
            </div>
          </div>
          <div className="plan-list">
            {feeds === null ? (
              <a href="./international/">{tr("International")} →</a>
            ) : !feeds.length && competition <= -3 ? (
              <Loading label={tr("Loading…")} />
            ) : null}
            <div className="plan-line plan-heading">
              <div aria-live="polite" aria-atomic="true">
                <h2>
                  {date(noon(day), {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </h2>
                <small>
                  {visible.length}{" "}
                  {tr(visible.length === 1 ? "match" : "matches")} ·{" "}
                  {tr("Local time")}
                </small>
              </div>
              <Action
                className="circle"
                aria-label={tr("Previous matchday")}
                disabled={!before}
                onClick={() => select(before)}
              >
                <ChevronLeft size={18} />
              </Action>
              <Action
                className="circle"
                aria-label={tr("Next matchday")}
                disabled={!after}
                onClick={() => select(after)}
              >
                <ChevronRight size={18} />
              </Action>
            </div>
            <div
              className="plan-scroll"
              key={day}
              role="region"
              aria-label={tr("Matches")}
              tabIndex={wide ? 0 : undefined}
            >
              {!!visible.length && (
                <Action
                  className={"pill min-h-11" + (brief ? " on" : "")}
                  aria-expanded={brief}
                  onClick={() => showBrief(!brief)}
                >
                  {tr("Matchday briefing")}
                </Action>
              )}
              {brief && !!visible.length && (
                <Suspense fallback={<Loading label={tr("Loading…")} />}>
                  <Brief
                    key={day}
                    games={visible}
                    schedule={games}
                    {...{ now, hour12, hide }}
                  />
                </Suspense>
              )}
              {Object.entries(groups).map(([name, matches]) => (
                <section key={name} className="card plan-group">
                  <h3>
                    {name}
                    <small>{matches.length}</small>
                  </h3>
                  {matches.map(renderGame)}
                </section>
              ))}
              {!visible.length && (
                <section className="card p-5">
                  <EmptyState
                    icon={<CalendarDays size={25} />}
                    title={tr(
                      days.length
                        ? "No matches on this day"
                        : "No matching fixtures",
                    )}
                    action={
                      days.length ? (
                        <Action
                          className="pill"
                          onClick={() => select(after ?? before)}
                        >
                          {date(noon(after ?? before))}
                        </Action>
                      ) : (
                        <Action className="pill" onClick={reset}>
                          {tr("Clear filters")}
                        </Action>
                      )
                    }
                  />
                </section>
              )}
            </div>
            {visible.length > 0 && (
              <Share key={path} path={path} label="Share matchday" />
            )}
          </div>
        </div>
      )}
    </article>
  );
}
