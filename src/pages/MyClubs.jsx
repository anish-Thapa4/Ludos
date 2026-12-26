import { trackEvent } from "../utils/appEvents.js";
// Combine followed clubs, upcoming fixtures, calendar downloads and locally saved player stars.
import { Segments } from "../components/Tabs.jsx";
import { tr } from "../utils/i18n.js";
import "./my-clubs/layout.css";
import "./my-clubs/fixtures.css";
import { useFixtures } from "../components/FixtureActions.jsx";
import { Share } from "../components/Season.jsx";
import { trackingPath } from "../utils/clubLinks.mjs";
import "../styles/clubs.css";
import { Loading, Action as FormaAction, Accordion } from "@anish-thapa4/forma";
import { MatchList } from "../components/MatchList.jsx";

import { lazy, Suspense, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { ClubPicker } from "../components/ClubPicker.jsx";
import { TrackedClub } from "../components/TrackedClub.jsx";

import { scheduleFor, nextGame, involves } from "../utils/matchday.mjs";
import { scrollBehavior } from "../utils/motion.js";
import { date } from "../utils/football.js";

const Players = lazy(() => import("../components/Players.jsx"));
const Compare = lazy(() => import("../components/Compare.jsx"));
const CalendarExport = lazy(() => import("../components/CalendarExport.jsx"));

/**
 * Personal dashboard uniting tracked clubs, combined chronological schedule, calendar export, and club comparisons.
 * Deduplicates shared fixtures across followed clubs into a single match list.
 * @param props
 */
export function MyClubs({
  wide,
  onGame,
  setPlayerOpen,
  shared,
  clubSearchOrder,
  hour12,
  changes,
  clubs,
  trackedIds: saved,
  choosePrimary,
  data,
  track,
  openPicker,
  onLeagueSelect,
}) {
  const [panel, setPanel] = useState(
    shared?.length === 2 ? "Compare" : "Clubs",
  );
  const comparing = panel === "Compare" && saved.length >= 2;
  const activePanel = comparing
    ? "Compare"
    : panel === "Schedule" && !wide
      ? "Schedule"
      : "Clubs";
  const [view, setView] = useState("Up next");
  const [filter, setFilter] = useState("");
  const [exporting, setExporting] = useState(false);
  const calendar = useRef(null);
  const schedule = scheduleFor(data, saved);
  const { summary, renderActions } = useFixtures(data, saved);
  /**
   * Switches the combined calendar to upcoming fixtures filtered to one club and scrolls it into focus.
   * @param id
   */
  function showSchedule(id) {
    filterSchedule(id);
    setView("Up next");
    setPanel(wide ? "Clubs" : "Schedule");
    requestAnimationFrame(() => {
      calendar.current?.focus({ preventScroll: true });
      calendar.current?.scrollIntoView({
        block: wide ? "nearest" : "start",
        behavior: scrollBehavior(),
      });
    });
  }
  function filterSchedule(id) {
    if (id && id !== filter) trackEvent("schedule_filtered");
    setFilter(id);
  }
  const add = (
    <FormaAction id="track-club" className="pill on" onClick={openPicker}>
      <Plus size={15} />
      {tr("Track a club")}
    </FormaAction>
  );
  const share = (
    <Share
      pageType="clubs"
      className="pill"
      label={tr("Share my clubs")}
      path={trackingPath(saved, saved[0])}
    />
  );
  const download = (
    <FormaAction
      className="pill"
      onClick={() => {
        trackEvent("calendar_open");
        setExporting(true);
      }}
    >
      {tr("Add to calendar")}
    </FormaAction>
  );
  const players = (
    <Suspense fallback={<Loading label={tr("Loading…")} />}>
      <Players personal {...{ clubs, setPlayerOpen }} />
    </Suspense>
  );
  return (
    <section className="favorites">
      <div className="clubs-header">
        <div>
          <h1>{tr("My Clubs")}</h1>
          <a
            href="./feed/"
            className="inline-flex items-center min-h-11 underline"
          >
            Club feed
          </a>
          <small>
            {saved.length
              ? saved.length +
                " " +
                (saved.length === 1 ? tr("club") : tr("clubs")) +
                " · " +
                tr("Saved on this device")
              : tr("Your personal football calendar")}
          </small>
        </div>
        {saved.length > 0 && (
          <div className="club-actions">
            {wide && (
              <>
                {share}
                {download}
              </>
            )}
            {add}
          </div>
        )}
      </div>
      {exporting && (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <CalendarExport
            teams={saved.map((id) => clubs[id][0])}
            schedule={schedule}
            close={() => setExporting(false)}
          />
        </Suspense>
      )}
      {!saved.length ? (
        <>
          <ClubPicker
            personal
            clubs={clubs}
            trackedIds={saved}
            {...{ track, openPicker, clubSearchOrder }}
          />
          {players}
          {summary}
        </>
      ) : (
        <div className="club-layout" data-panel={activePanel}>
          <div className="club-browse">
            {wide && saved.length === 1 ? (
              <h2>{tr("Tracked clubs")}</h2>
            ) : (
              <Segments
                shortTooltip
                label={tr("My Clubs")}
                values={[
                  "Clubs",
                  ...(!wide ? ["Schedule"] : []),
                  ...(saved.length >= 2 ? ["Compare"] : []),
                ]}
                value={activePanel}
                onChange={setPanel}
              />
            )}
            {comparing && (
              <Suspense fallback={<Loading label={tr("Loading…")} />}>
                <Compare {...{ data, clubs, saved, shared }} />
              </Suspense>
            )}
            <div
              className="tracked-list"
              role="region"
              aria-label={tr("Tracked clubs")}
            >
              {changes.length > 0 && (
                <section className="card px-4">
                  <Accordion
                    items={[
                      {
                        title:
                          tr("Since your last visit") + " · " + changes.length,
                        content: (
                          <div role="region" aria-label="Recent club changes">
                            {changes.map((change) => (
                              <div
                                key={change.id}
                                className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3"
                              >
                                <div>
                                  <b>{change.name}</b>
                                  <small>
                                    {change.league} ·{" "}
                                    {date(change.from, {
                                      month: "short",
                                      day: "numeric",
                                    })}{" "}
                                    –{" "}
                                    {date(change.to, {
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </small>
                                </div>
                                <b className="tabular-nums">
                                  {change.rank} · {change.points}
                                </b>
                              </div>
                            ))}
                          </div>
                        ),
                      },
                    ]}
                  />
                </section>
              )}
              {saved.map((id) => (
                <TrackedClub
                  data={data}
                  key={id}
                  teams={clubs[id]}
                  primary={id === saved[0]}
                  makePrimary={() => {
                    trackEvent("primary_changed");
                    choosePrimary(id);
                  }}
                  showSchedule={() => showSchedule(id)}
                  next={nextGame(
                    schedule.filter((game) => involves(game, id)),
                    Date.now(),
                  )}
                  hour12={hour12}
                  remove={() => track(id)}
                  onLeagueSelect={onLeagueSelect}
                />
              ))}
              {players}
              {!wide && share}
            </div>
          </div>
          <div ref={calendar} tabIndex={-1} className="club-calendar">
            <Segments
              shortTooltip
              label={tr("Club schedule")}
              values={["Up next", "Past games"]}
              value={view}
              onChange={(next) => {
                if (next !== view && next === "Past games")
                  trackEvent("past_games");
                setView(next);
              }}
            />
            <MatchList
              onGame={(game) => onGame({ game, index: game.competitionIndex })}
              renderActions={renderActions}
              games={schedule}
              filter={filter}
              setFilter={filterSchedule}
              clubs={saved.map((id) => clubs[id][0])}
              future={view === "Up next"}
              hour12={hour12}
            />
            {!wide && download}
            {summary}
          </div>
        </div>
      )}
    </section>
  );
}
