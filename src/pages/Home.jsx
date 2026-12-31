import { useNations } from "./international/useNations.js";
import { ClubFeedLink } from "../components/ClubFeedLink.jsx";
import { Action, Loading } from "@anish-thapa4/forma";
// Home owns onboarding, the matchday clock and the selected preview league.
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import {
  SlidersHorizontal,
  ArrowRight,
  Newspaper,
  ChartColumn,
  BookOpen,
} from "lucide-react";
import { scrollToTop } from "../utils/football.js";
import { ClubPicker } from "../components/ClubPicker.jsx";
import { FootballOverview } from "./home/FootballOverview.jsx";
const YourMatchday = lazy(() =>
  import("./home/YourMatchday.jsx").then((m) => ({ default: m.YourMatchday })),
);
import { Skeleton } from "../components/Skeleton.jsx";
import { UpdateStatus } from "../components/UpdateStatus.jsx";
import { useStored } from "../utils/useStored.js";
import { layout, defaultLayout } from "./home/dashboard.mjs";
import { read, save } from "../utils/storage.js";
import { freshness, scheduleFor } from "../utils/matchday.mjs";
import "./home/preview.css";
import "./home/matchday.css";
import { LeaguePreview } from "./home/LeaguePreview.jsx";
const HomeTeams = lazy(() => import("./international/HomeTeams.jsx"));
const Starred = lazy(() => import("../components/FixtureActions.jsx"));
const Dashboard = lazy(() => import("./home/Dashboard.jsx"));
const Headlines = lazy(() => import("./home/Headlines.jsx"));

/**
 * Home page combining first-visit club onboarding, personalized or global matchday view, and a live league preview.
 * Refreshes the displayed matchday clock every 30 seconds and on tab visibility changes.
 * @param props
 */
export function Home({
  loading,
  preferences,
  preview,
  select,
  clubSearchOrder,
  data,
  league,
  trackedIds,
  track,
  hour12,
  openTab,
  clubs,
  changes,
  openPicker,
  active,
  refreshing,
  notice,
  dismiss,
}) {
  const { followed } = useNations();
  const [editing, setEditing] = useState(false);
  const [savedLayout] = useStored("dashboard", defaultLayout);
  const order = layout(savedLayout);
  const [onboarding, showPicker] = useState(
    () => !trackedIds.length && !followed.length && !read("onboarded"),
  );
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const update = () => tick(Date.now());
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const [stars] = useStored("starredFixtures", []);
  const summary = stars.length ? (
    <Suspense fallback={<Loading label={tr("Loading…")} />}>
      <Starred {...{ data, hour12 }} />
    </Suspense>
  ) : null;
  const personal = trackedIds.length > 0 || followed.length > 0;
  const Matchday = followed.length ? HomeTeams : YourMatchday;
  const schedule = useMemo(
    () => scheduleFor(data, personal ? trackedIds : null),
    [data, trackedIds, personal],
  );
  /**
   * Marks onboarding complete, hides the initial club picker, and resets scroll and transient feedback.
   */
  function finish() {
    save("onboarded", true);
    showPicker(false);
    dismiss();
    scrollToTop();
  }
  const id = preview ?? league;
  const { updated, stale } = freshness(data, active, now, [
    ...new Set([id, ...schedule.map((g) => g.competitionIndex)]),
  ]);
  const headlines = preferences.headlines && (
    <Suspense fallback={<Loading label={tr("Loading…")} />}>
      <Headlines data={data} now={now} still={preferences.still} />
    </Suspense>
  );
  return (
    <>
      <div className="status-bar home-status">
        <UpdateStatus {...{ hour12, updated, stale, refreshing, notice }} />
        <div className="home-tools">
          <ClubFeedLink inline href="./planner/" label="Match planner" />
          <Action
            className={"pill" + (editing ? " on" : "")}
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            <SlidersHorizontal size={16} />
            {tr("Edit Home")}
          </Action>
        </div>
      </div>
      <article className="ludos-home">
        {headlines}
        {editing && (
          <Suspense fallback={<Loading label={tr("Loading…")} />}>
            <Dashboard section="Edit Home" {...{ now, data, hour12 }} />
          </Suspense>
        )}
        {onboarding && (
          <ClubPicker
            {...{
              clubs,
              trackedIds,
              track,
              finish,
              openPicker,
              clubSearchOrder,
            }}
          />
        )}
        {!order.includes("day") && !onboarding && (
          <h1 className="sr-only">{tr("Home")}</h1>
        )}
        {order.map((section) =>
          section === "day" ? (
            <div className="matchday-layout" key={section}>
              <div className="day-stack">
                {trackedIds.length > 0 && loading ? (
                  <Skeleton label={tr("Loading matches…")} compact />
                ) : personal ? (
                  <Suspense
                    fallback={
                      <Skeleton label={tr("Loading matches…")} compact />
                    }
                  >
                    <Matchday
                      followed={followed}
                      starred={summary}
                      games={schedule}
                      {...{ data, clubs, trackedIds, changes, now, hour12 }}
                    />
                  </Suspense>
                ) : (
                  <FootballOverview
                    games={schedule}
                    {...{ now, hour12, openPicker, onboarding }}
                  />
                )}
                {!personal && summary}
              </div>
              <LeaguePreview
                {...{
                  id,
                  select,
                  data,
                  now,
                  personal,
                  trackedIds,
                  hour12,
                  track,
                  openTab,
                }}
              />{" "}
            </div>
          ) : section === "links" ? (
            <div className="welcome-links" key={section}>
              {[
                [Newspaper, "Club Feed", "Read and save headlines.", "feed"],
                [ChartColumn, "Stats", "Compare club trophy records.", "stats"],
                [BookOpen, "Learn", "Get to grips with the rules.", "learn"],
              ].map(([Icon, name, copy, url]) => (
                <a href={"./" + url + "/"} className="card" key={url}>
                  <Icon size={21} />
                  <span>
                    <strong>{tr(name)}</strong>
                    <small>{tr(copy)}</small>
                  </span>
                  <ArrowRight size={16} />
                </a>
              ))}
            </div>
          ) : (
            <Suspense
              key={section}
              fallback={<Loading label={tr("Loading…")} />}
            >
              <Dashboard
                preview={id}
                {...{ section, trackedIds, now, data, hour12, loading }}
              />
            </Suspense>
          ),
        )}
      </article>
    </>
  );
}
