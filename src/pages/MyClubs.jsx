// Combine followed clubs, upcoming fixtures, calendar downloads and locally saved player stars.
import { Segments } from "../components/Tabs.jsx";
import { tr } from "../utils/i18n.js";
import "./my-clubs/layout.css";
import "./my-clubs/fixtures.css";
import { useFixtures } from "../components/FixtureActions.jsx";
import { Share } from "../components/Season.jsx";
import { trackingPath } from "../utils/clubLinks.mjs";
import "../styles/clubs.css";
import { Action as FormaAction, Accordion } from "@anish-thapa4/forma";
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
    setFilter(id);
    setView("Up next");
    calendar.current.focus({ preventScroll: true });
    calendar.current.scrollIntoView({
      block: "start",
      behavior: scrollBehavior(),
    });
  }
  const add = (
    <FormaAction id="track-club" className="pill on" onClick={openPicker}>
      <Plus size={15} />
      {tr("Track a club")}
    </FormaAction>
  );
  return (
    <section className="favorites">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words">{tr("My Clubs")}</h1>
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
        {saved.length > 0 && add}
      </div>
      {summary}
      <Suspense fallback={null}>
        <Players personal {...{ clubs, setPlayerOpen }} />
      </Suspense>
      {saved.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <Share
            className="pill"
            label={tr("Share my clubs")}
            path={trackingPath(saved, saved[0])}
          />
          <FormaAction className="pill" onClick={() => setExporting(true)}>
            {tr("Add to calendar")}
          </FormaAction>
          {exporting && (
            <Suspense fallback={<small>{tr("Loading…")}</small>}>
              <CalendarExport
                teams={saved.map((id) => clubs[id][0])}
                schedule={schedule}
                close={() => setExporting(false)}
              />
            </Suspense>
          )}
        </div>
      )}
      {saved.length > 1 && (
        <FormaAction className="jump-calendar" onClick={() => showSchedule("")}>
          {tr("Jump to match calendar ↓")}
        </FormaAction>
      )}
      {changes.length > 0 && (
        <section className="card mb-5 px-4">
          <Accordion
            items={[
              {
                title: tr("Since your last visit") + " · " + changes.length,
                content: (
                  <div
                    className="scroll-list"
                    role="region"
                    aria-label="Recent club changes"
                    tabIndex={0}
                  >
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
      {!saved.length ? (
        <ClubPicker
          personal
          clubs={clubs}
          trackedIds={saved}
          {...{ track, openPicker, clubSearchOrder }}
        />
      ) : (
        <div className="club-layout">
          <div
            className="tracked-list"
            tabIndex={0}
            role="region"
            aria-label={tr("Tracked clubs")}
          >
            {saved.map((id) => (
              <TrackedClub
                data={data}
                key={id}
                teams={clubs[id]}
                primary={id === saved[0]}
                makePrimary={() => choosePrimary(id)}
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
          </div>
          <div
            ref={calendar}
            tabIndex={-1}
            className="club-calendar min-w-0 grid gap-3"
          >
            <Segments
              shortTooltip
              label={tr("Club schedule")}
              values={["Up next", "Past games"]}
              value={view}
              onChange={setView}
            />
            <MatchList
              onGame={(game) => onGame({ game, index: game.competitionIndex })}
              renderActions={renderActions}
              games={schedule}
              filter={filter}
              setFilter={setFilter}
              clubs={saved.map((id) => clubs[id][0])}
              future={view === "Up next"}
              hour12={hour12}
            />
          </div>
        </div>
      )}
      {saved.length >= 2 && (
        <Suspense fallback={null}>
          <Compare {...{ data, clubs, saved, shared }} />
        </Suspense>
      )}
    </section>
  );
}
