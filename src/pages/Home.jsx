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
  return (
    <article className="ludos-home">
      <a className="pill w-fit ml-auto mb-3" href="./feed/">
        Club feed <ArrowRight size={16} />
      </a>
      {preferences.headlines && (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <Headlines data={data} now={now} still={preferences.still} />
        </Suspense>
      )}
      {onboarding && (
        <ClubPicker
          {...{ clubs, trackedIds, track, finish, openPicker, clubSearchOrder }}
        />
      )}
      <div className="matchday-layout">
        {personal && loading ? (
          <Skeleton label={tr("Loading matches…")} compact />
        ) : personal ? (
          <YourMatchday
            games={schedule}
            {...{ data, clubs, trackedIds, changes, now, hour12 }}
          />
        ) : (
          <FootballOverview
            games={schedule}
            {...{ now, hour12, openPicker, onboarding }}
          />
        )}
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
      <UpdateStatus {...{ hour12, updated, stale, refreshing, notice }} />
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
  );
}
