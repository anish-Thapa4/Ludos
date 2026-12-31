import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { Action } from "@anish-thapa4/forma";
import { date } from "../../utils/football.js";
import { tr } from "../../utils/i18n.js";
import { current } from "../../data/season.js";
import { calendarDays, dayKey, noon, shift } from "./schedule.mjs";

export function MatchCalendar({ day, today, select, days, byDay, wide }) {
  const [expanded, expand] = useState(false);
  const month = wide || expanded;
  const cells = calendarDays(day, month);
  const first = current + "-07-01";
  const last = current + 1 + "-12-31";
  const startMonth = day.slice(0, 8) + "01";
  const label = date(noon(day), { month: "long", year: "numeric" });
  const selected = useRef(null);
  const moving = useRef(false);
  useLayoutEffect(() => {
    if (moving.current) selected.current?.focus();
    moving.current = false;
  }, [day]);
  function move(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
      event.key
    ];
    if (!offset) return;
    event.preventDefault();
    const target = shift(day, offset);
    if (target < first || target > last) return;
    moving.current = true;
    select(target);
  }
  function step(direction) {
    if (!month) {
      const target = shift(day, 7 * direction);
      return select(target < first ? first : target > last ? last : target);
    }
    const target = noon(startMonth);
    target.setMonth(target.getMonth() + direction);
    const start = dayKey(target);
    select(days.find((d) => d.startsWith(start.slice(0, 7))) ?? start);
  }
  return (
    <section className="card plan-calendar" aria-label={tr("Match calendar")}>
      <div className="plan-line">
        {wide ? (
          <h2>{label}</h2>
        ) : (
          <Action
            type="button"
            className="plan-month"
            aria-expanded={month}
            onClick={() => expand(!month)}
          >
            {label}
            <ChevronDown size={15} />
          </Action>
        )}
        {today >= first && today <= last && (
          <Action className="plan-today" onClick={() => select(today)}>
            {tr("Today")}
          </Action>
        )}
        <Action
          aria-label={tr(month ? "Previous month" : "Previous week")}
          disabled={cells[0] <= first}
          onClick={() => step(-1)}
        >
          <ChevronLeft size={17} />
        </Action>
        <Action
          aria-label={tr(month ? "Next month" : "Next week")}
          disabled={cells.at(-1) >= last}
          onClick={() => step(1)}
        >
          <ChevronRight size={17} />
        </Action>
      </div>
      <div className="plan-dates">
        {cells.slice(0, 7).map((d) => (
          <small key={"weekday" + d}>
            {date(noon(d), { weekday: "short" })}
          </small>
        ))}
        {cells.map((d) => {
          const count = byDay[d]?.length || 0;
          const outside = month && d.slice(0, 7) !== day.slice(0, 7);
          return (
            <Action
              type="button"
              key={d}
              ref={d === day ? selected : null}
              tabIndex={d === day ? 0 : -1}
              onKeyDown={move}
              onClick={() => {
                select(d);
                expand(false);
              }}
              aria-label={
                date(noon(d), { dateStyle: "full" }) +
                " · " +
                count +
                " " +
                tr(count === 1 ? "match" : "matches")
              }
              aria-pressed={d === day}
              aria-current={d === today ? "date" : undefined}
              disabled={d < first || d > last}
              data-outside={outside}
            >
              {Number(d.slice(-2))}
              <span aria-hidden="true" className="plan-dots">
                {Array.from({ length: Math.min(count, 3) }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            </Action>
          );
        })}
      </div>
    </section>
  );
}
