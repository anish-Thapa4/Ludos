import { useFixtures } from "../components/FixtureActions.jsx";
import { ClubFeedLink } from "../components/ClubFeedLink.jsx";
import { Loading } from "@anish-thapa4/forma";
// Home owns onboarding, the matchday clock and the selected preview league.
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import { ArrowRight, Trophy, ChartColumn, BookOpen } from "lucide-react";
import { scrollToTop } from "../utils/football.js";
import { ClubPicker } from "../components/ClubPicker.jsx";
import { FootballOverview } from "./home/FootballOverview.jsx";
import { YourMatchday } from "./home/YourMatchday.jsx";
import { Skeleton } from "../components/Skeleton.jsx";
import { UpdateStatus } from "../components/UpdateStatus.jsx";
import { read, save } from "../utils/storage.js";
import { freshness, scheduleFor } from "../utils/matchday.mjs";
import "./home/preview.css";
import "./home/matchday.css";
import { LeaguePreview } from "./home/LeaguePreview.jsx";
const Headlines = lazy(() => import("./home/Headlines.jsx"));

/**
 * Home page combining first-visit club onboarding, personalized or global matchday view, and a live league preview.
 * Refreshes the displayed matchday clock every 30 seconds and on tab visibility changes.
 * @param props
 */
export function Home({
  wide,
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
  const [onboarding, showPicker] = useState(
    () => !trackedIds.length && !read("onboarded"),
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
  const { summary } = useFixtures(data, trackedIds, hour12);
  const personal = trackedIds.length > 0;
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
      <div className="status-bar">
        <UpdateStatus {...{ hour12, updated, stale, refreshing, notice }} />
      </div>
      <article className="ludos-home">
        {wide && !personal && <ClubFeedLink />}
        {headlines}
        {!wide && !personal && <ClubFeedLink />}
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
        <div className="matchday-layout">
          <div className="day-stack">
            {personal && loading ? (
              <Skeleton label={tr("Loading matches…")} compact />
            ) : personal ? (
              <YourMatchday
                starred={summary}
                games={schedule}
                {...{ data, clubs, trackedIds, changes, now, hour12 }}
              />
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

        <div className="welcome-links">
          {[
            [Trophy, "Cups", "Follow the road to the final.", "cups"],
            [ChartColumn, "Stats", "Compare club trophy records.", "stats"],
            [BookOpen, "Learn", "Get to grips with the rules.", "learn"],
          ].map(([Icon, name, copy, url]) => (
            <a href={"./" + url + "/"} className="card" key={url}>
              <Icon size={21} />
              <span>
                <strong>{name}</strong>
                <small>{copy}</small>
              </span>
              <ArrowRight size={16} />
            </a>
          ))}
        </div>
      </article>
    </>
  );
}
