import { CalendarDays, Star } from "lucide-react";
import { EmptyState, Action } from "@anish-thapa4/forma";
import { downloadFile } from "../../components/CalendarExport.jsx";
import { current } from "../../data/season.js";
import { calendar } from "../../utils/calendar.mjs";
import { date } from "../../utils/football.js";
import { tr } from "../../utils/i18n.js";
import { dayKey, noon } from "./schedule.mjs";

export default function Watchlist({ stars, exit, clashes, now, renderGame }) {
  const { sorted, unstar } = stars;
  if (!sorted.length)
    return (
      <section className="card p-5">
        <EmptyState
          icon={<Star size={24} />}
          title={tr("No starred matches")}
          action={
            <Action className="pill" onClick={exit}>
              {tr("Browse matches")}
            </Action>
          }
        >
          {tr(
            "Star upcoming matches to check for overlaps and export them together.",
          )}
        </EmptyState>
      </section>
    );
  const fixtures = sorted.map((entry) => entry.game).filter(Boolean);
  const { text, count, skipped } = calendar(
    fixtures,
    null,
    current,
    document.baseURI,
    now,
  );
  const groups = Object.groupBy(fixtures, (g) => dayKey(g.date));
  const dates = Object.keys(groups);
  const today = dayKey(now);
  const ordered = dates
    .filter((d) => d >= today)
    .concat(dates.filter((d) => d < today).reverse());
  return (
    <div className="plan-columns">
      <section className="card plan-export">
        <h2>
          {tr("Starred matches")} · {sorted.length}
        </h2>
        {clashes.size > 0 && (
          <small>
            {tr(
              "Overlaps assume two hours per match unless an end time is available.",
            )}
          </small>
        )}
        {!!count && (
          <>
            <Action
              className="pill on"
              onClick={() => downloadFile(text, "ludos-watchlist.ics")}
            >
              <CalendarDays size={16} />
              {tr("Download .ics")} · {count}
            </Action>
            <small>{tr("Confirmed kickoffs only · 15-minute alerts")}</small>
          </>
        )}
        {!!skipped && (
          <small>
            {skipped} · {tr("Kickoff unconfirmed")}
          </small>
        )}
        <Action className="pill" onClick={exit}>
          {tr("Browse matches")}
        </Action>
      </section>
      <div
        className="plan-list plan-scroll"
        role="region"
        aria-label={tr("Starred matches")}
        tabIndex={0}
      >
        {ordered.map((day) => (
          <section key={day} className="card plan-group">
            <h2>{date(noon(day), { dateStyle: "full" })}</h2>
            {groups[day].map((g) => (
              <div
                key={g.competitionIndex + "-" + (g.eventId || g.date)}
                className="plan-entry"
              >
                <small>{g.competition}</small>
                {renderGame(g)}
              </div>
            ))}
          </section>
        ))}
        {sorted
          .filter((s) => !s.game)
          .map(({ item }) => (
            <div key={item.id} className="card p-4">
              <small>
                {date(item.date)} · {tr("Fixtures unavailable")}
              </small>
              <p>
                {item.home} vs {item.away}
              </p>
              <Action className="pill" onClick={() => unstar(item)}>
                {tr("Unstar")}
              </Action>
            </div>
          ))}
      </div>
    </div>
  );
}
