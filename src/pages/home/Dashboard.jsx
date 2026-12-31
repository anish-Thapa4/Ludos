import { useMemo, useState } from "react";
import { Action, Loading } from "@anish-thapa4/forma";
import {
  ArrowUp,
  ArrowDown,
  Bell,
  CalendarDays,
  ArrowRight,
  X,
} from "lucide-react";
import { useStored } from "../../utils/useStored.js";
import { tr } from "../../utils/i18n.js";
import { date, time } from "../../utils/football.js";
import { gameKey, scheduleFor } from "../../utils/matchday.mjs";
import { competitionPath } from "../../data/routes.mjs";
import { codes, competitionNames, leagues } from "../../data/competitions.mjs";
import { current } from "../../data/season.js";
import { Tabs } from "../../components/Tabs.jsx";
import { MatchRow } from "./FootballOverview.jsx";
import { Dropdown } from "../../components/Dropdown.jsx";
import { useMatchOptions } from "../../components/Reminder.jsx";
import { dayKey, shift, noon } from "../planner/schedule.mjs";

import { widgets, defaultLayout, layout, favourites } from "./dashboard.mjs";
import "./dashboard.css";

function Editor(props) {
  const [saved, save] = useStored("dashboard", defaultLayout);
  const order = layout(saved);
  function move(index, delta) {
    const next = order.slice();
    next.splice(index + delta, 0, ...next.splice(index, 1));
    save(next);
  }
  return (
    <>
      {Object.keys(widgets)
        .sort(
          (a, b) =>
            (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) -
            (order.indexOf(b) < 0 ? 99 : order.indexOf(b)),
        )
        .map((key) => {
          const i = order.indexOf(key);
          return (
            <div key={key} className="home-setting">
              <label>
                <input
                  type="checkbox"
                  checked={i >= 0}
                  disabled={i >= 0 && order.length === 1}
                  onChange={() =>
                    save(
                      i < 0 ? [...order, key] : order.filter((k) => k !== key),
                    )
                  }
                />
                {tr(widgets[key])}
              </label>
              {i >= 0 &&
                [
                  [-1, ArrowUp, "Move up"],
                  [1, ArrowDown, "Move down"],
                ].map(([delta, Icon, label]) => (
                  <Action
                    key={label}
                    className="circle"
                    aria-label={tr(label) + " · " + tr(widgets[key])}
                    disabled={!order[i + delta]}
                    onClick={() => move(i, delta)}
                  >
                    <Icon size={17} />
                  </Action>
                ))}
            </div>
          );
        })}
      <Action className="pill" onClick={() => save(defaultLayout)}>
        {tr("Restore layout")}
      </Action>
      <Alerts {...props} />
    </>
  );
}

function Alerts({ hour12 }) {
  const { alerts, toggle, lead } = useMatchOptions();
  const list = Object.entries(alerts).sort((a, b) => a[1].at - b[1].at);
  return (
    <div>
      <h3>
        <Bell size={17} /> {tr("Kickoff reminders")} · {list.length}
      </h3>
      {list.map(([id, { title, at }]) => (
        <div className="home-setting" key={id}>
          <div className="grow">
            <a href={"./planner/?day=" + dayKey(at)}>{title}</a>
            <small>
              {tr("Alert")} · {date(at - lead)} · {time(at - lead, hour12)}
            </small>
          </div>
          <Action
            className="circle"
            aria-label={tr("Cancel reminder") + " · " + title}
            onClick={() => toggle(id, title, at)}
          >
            <X size={17} />
          </Action>
        </div>
      ))}
      <small>{tr("Keep Ludos open for alerts.")}</small>
    </div>
  );
}

function Week({ now, data, trackedIds, loading, hour12, preview }) {
  const [stored, save] = useStored("favouriteCompetitions", []);
  const pinned = useMemo(() => favourites(stored), [stored]);
  const available = codes.filter((code) => !pinned.includes(code));
  const [period, choose] = useState(1);
  const [selected, select] = useState(null);
  const today = dayKey(now);
  const start = shift(today, period ? 0 : -7);
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  const fallback = !trackedIds.length && !pinned.length;
  const groups = useMemo(() => {
    const ids = new Set(trackedIds);
    const sources = new Set(fallback ? [codes[preview]] : pinned);
    const end = shift(start, 7);
    const filtered = data.map(({ games }, i) => ({
      games: games.filter((g) => {
        if (!sources.has(codes[i]) && !g.teams.some((t) => ids.has(t.id)))
          return false;
        const day = dayKey(g.date);
        return day >= start && day < end;
      }),
    }));
    return Object.groupBy(scheduleFor(filtered, null, true), (g) =>
      dayKey(g.date),
    );
  }, [data, trackedIds, pinned, fallback, preview, start]);
  const active = days.includes(selected)
    ? selected
    : ((period
        ? days.find((d) => groups[d])
        : days.findLast((d) => groups[d])) ?? days[0]);
  const matches = groups[active] ?? [];
  const short = (d) => date(noon(d), { month: "short", day: "numeric" });
  return (
    <section className="dashboard-widget week-tracker card">
      <header>
        <div>
          <span className="kicker">
            <CalendarDays size={15} />
            {short(start)} – {short(days[6])}
          </span>
          <h2>{tr("Seven days")}</h2>
        </div>
        <Tabs
          items={["Past week", "Next week"]}
          value={period}
          onChange={(i) => {
            choose(i);
            select(null);
          }}
          label="Seven days"
        />
      </header>
      <div className="week-sources">
        {!!trackedIds.length && (
          <a className="week-source" href="./my-clubs/">
            {tr("My Clubs")} · {trackedIds.length}
          </a>
        )}
        {(fallback ? [codes[preview]] : pinned).map((code) => {
          const i = codes.indexOf(code);
          return (
            <div className="week-source" key={code}>
              <a href={competitionPath(i, current, !leagues.includes(i))}>
                {fallback && tr("Preview league") + " · "}
                {competitionNames[i]}
              </a>
              {!fallback && (
                <button
                  type="button"
                  className="circle"
                  aria-label={
                    tr("Remove favourite") + " · " + competitionNames[i]
                  }
                  onClick={() => {
                    save(pinned.filter((c) => c !== code));
                    select(null);
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          );
        })}
        {available.length > 0 && (
          <Dropdown
            label="Favourite competitions"
            options={[
              { id: "", name: "Add competition" },
              ...available.map((id) => ({
                id,
                name: competitionNames[codes.indexOf(id)],
              })),
            ]}
            value=""
            onChange={(id) => {
              if (id) {
                save([...pinned, id]);
                select(null);
              }
            }}
          />
        )}
      </div>
      <div className="week-grid">
        {days.map((d) => {
          const count = groups[d]?.length ?? 0;
          return (
            <button
              type="button"
              key={d}
              aria-pressed={d === active}
              aria-current={d === today ? "date" : undefined}
              title={date(noon(d))}
              onClick={() => select(d)}
            >
              <span>{date(noon(d), { weekday: "short" })}</span>
              <strong>{noon(d).getDate()}</strong>
              <small>{count}</small>
              <span className="sr-only">
                {tr("matches")} · {date(noon(d), { month: "long" })}
              </span>
            </button>
          );
        })}
      </div>
      <div className="week-detail">
        <div className="week-date">
          <strong aria-live="polite">
            {date(noon(active))} · {matches.length}
          </strong>
          <a href={"./planner/?day=" + active}>
            {tr("Match planner")} <ArrowRight size={15} />
          </a>
        </div>
        {loading ? (
          <Loading label={tr("Loading…")} />
        ) : matches.length ? (
          <div
            className="week-matches"
            role="region"
            aria-label={tr("Matches")}
            tabIndex={0}
          >
            {matches.map((game) => (
              <MatchRow key={gameKey(game)} {...{ game, now, hour12 }} />
            ))}
          </div>
        ) : (
          <small>{tr("No matches on this day")}</small>
        )}
      </div>
    </section>
  );
}

export default function Dashboard({ section, ...props }) {
  if (section === "week") return <Week {...props} />;
  return (
    <section className="dashboard-widget card">
      <h2>{tr("Edit Home")}</h2>
      <Editor {...props} />
    </section>
  );
}
