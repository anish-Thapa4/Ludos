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
import { gameKey, scheduleFor } from "../utils/matchday.mjs";
import { fixtureMeta } from "../utils/season/predictions.mjs";
import { useRemembered } from "../utils/useRemembered.js";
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

const Watchlist = lazy(() => import("./planner/Watchlist.jsx"));
const competitions = [
  { id: -1, name: "All competitions" },
  ...[
    ...leagues,
    ...codes.map((_, i) => i).filter((i) => !leagues.includes(i)),
  ].map((id) => ({ id, name: competitionNames[id] })),
];

export default function Planner({ data, saved, wide, hour12, now }) {
  const [link] = useState(() => readPlan(location.search, current));
  const [scope, setScope] = useState(link.starred ? "Starred" : "All matches");
  const [competition, setCompetition] = useState(link.competition);
  const [query, search] = useState("");
  const [selected, select] = useState(link.day);
  // Preserve explicit choices on reload without storing searches or club IDs.
  useEffect(() => {
    if (history.state?.popup) return;
    const url = new URL(location.href);
    const params = url.searchParams;
    if (selected) params.set("day", selected);
    else params.delete("day");
    if (competition >= 0) params.set("competition", codes[competition]);
    else params.delete("competition");
    if (scope === "Starred") params.set("view", "starred");
    else params.delete("view");
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
  }, [selected, competition, scope]);
  const [hide, mask] = useRemembered(
    "hidePlannerScores",
    false,
    (v) => typeof v === "boolean",
  );
  const stars = useStars(data);
  const today = dayKey(now);
  const games = useMemo(() => scheduleFor(data, null, true), [data]);
  const byDay = useMemo(
    () =>
      Object.groupBy(
        games.filter(
          (g) =>
            (competition === -1 || competition === g.competitionIndex) &&
            (scope !== "My Clubs" ||
              g.teams.some((t) => saved.includes(t.id))) &&
            (!query.trim() || g.teams.some((t) => matchesSearch(t, query))),
        ),
        (g) => dayKey(g.date),
      ),
    [competition, scope, saved, query, games],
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
    (competition < 0 ? "" : "&competition=" + codes[competition]);
  function renderGame(game) {
    const key = gameKey(game);
    const savedItem = stars.sorted.find(
      (s) => s.game && gameKey(s.game) === key,
    )?.item;
    const item =
      savedItem ??
      (!game.done &&
        Date.parse(game.date) > now &&
        fixtureMeta(data[game.competitionIndex], game));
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
          ...(saved.length ? ["My Clubs"] : []),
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
            <MatchCalendar {...{ day, today, select, days, byDay, wide }} />
            <div className="plan-search">
              <Dropdown
                label="Competition"
                options={competitions}
                value={competition}
                onChange={(value) => {
                  setCompetition(value);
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
            {visible.length > 0 && (
              <Share key={path} path={path} label="Share matchday" />
            )}
          </div>
        </div>
      )}
    </article>
  );
}
