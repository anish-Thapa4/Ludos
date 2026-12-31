import { useState } from "react";
import { Action } from "@anish-thapa4/forma";
import { Sheet } from "./Sheet.jsx";
import { current } from "../data/season.js";
import { calendar, calendarPath } from "../utils/calendar.mjs";
import { trackEvent } from "../utils/appEvents.js";
/**
 * Dialog for exporting upcoming confirmed fixtures as an `.ics` file or subscribing to a single club's feed.
 * @param props
 */
export default function CalendarExport({ teams, schedule, close }) {
  const [id, select] = useState(teams.length === 1 ? teams[0].id : "");
  const club = teams.find((t) => t.id === id);
  const feed = club && new URL(calendarPath(club), document.baseURI).href;
  const { text, count, skipped } = calendar(
    schedule,
    club ? [club] : teams,
    current,
    document.baseURI,
  );
  function exported() {
    trackEvent("calendar_export");
  }
  function download() {
    downloadFile(
      text,
      club ? calendarPath(club).split("/")[1] : "ludos-my-clubs.ics",
    );
  }
  return (
    <Sheet title="Add to calendar" close={close}>
      <div className="grid gap-3">
        {teams.length > 1 ? (
          <div className="club-results">
            <div className="flex flex-wrap gap-2">
              {[{ id: "", name: "All clubs" }, ...teams].map((t) => (
                <Action
                  key={t.id}
                  className={id === t.id ? "pill on" : "pill"}
                  aria-pressed={id === t.id}
                  onClick={() => select(t.id)}
                >
                  {t.name}
                </Action>
              ))}
            </div>
          </div>
        ) : (
          <b>{club.name}</b>
        )}
        <p>
          {count} confirmed {count === 1 ? "fixture" : "fixtures"} · 15-minute
          alerts
        </p>
        {skipped > 0 && (
          <small>{skipped} left out until kickoff is confirmed.</small>
        )}
        {count > 0 && (
          <Action className="pill on" onClick={download}>
            Download .ics
          </Action>
        )}
        {feed ? (
          <>
            <p>
              Subscribe for schedule changes. Your calendar decides when to
              refresh.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                className="pill"
                href={feed.replace(/^https?:/, "webcal:")}
                onClick={exported}
              >
                Subscribe
              </a>
              <a className="pill" href={feed} onClick={exported}>
                Calendar URL
              </a>
            </div>
          </>
        ) : (
          <small>Select one club to subscribe to its schedule.</small>
        )}
      </div>
    </Sheet>
  );
}
/**
 * Triggers a browser download of an `.ics` calendar blob and records a `calendar_export` event.
 * @param text
 * @param name
 */
export function downloadFile(text, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  trackEvent("calendar_export");
}

/**
 * Inline button that downloads an `.ics` invite for one confirmed fixture, or renders nothing if unscheduled.
 * @param props
 */
export function FixtureCalendar({ game }) {
  const { text, count } = calendar(
    [game],
    game.teams,
    current,
    document.baseURI,
  );
  return count ? (
    <button
      className="pill"
      onClick={() => downloadFile(text, "ludos-fixture.ics")}
    >
      Add to calendar
    </button>
  ) : null;
}
