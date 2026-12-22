import { tr } from "../utils/i18n.js";
import { EmptyState, Badge, Action as FormaAction } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { revealOnEntry, scrollBehavior } from "../utils/motion.js";
import { Reminder, useMatchOptions } from "./Reminder.jsx";
import {
  matchLabel,
  kickoff,
  pending,
  score,
  scored,
  updating,
} from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

function MatchDay({
  days,
  groups,
  hour12,
  competition,
  future,
  title,
  onGame,
  renderActions,
}) {
  const [selected, choose] = useState(future ? days[0] : days.at(-1));
  const index = days.includes(selected)
    ? days.indexOf(selected)
    : future
      ? 0
      : days.length - 1;
  const day = days[index];
  const { matchdays } = useMatchOptions();
  const visible = future
    ? days.slice(index, index + matchdays)
    : days.slice(Math.max(0, index - matchdays + 1), index + 1).reverse();
  const rail = useRef(null);
  useLayoutEffect(() => {
    const strip = rail.current;
    if (!strip) return;
    if (!strip) return;
    const item = strip.children[index];
    function center() {
      strip.scrollTo({
        left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2,
        behavior: strip.dataset.ready ? scrollBehavior() : "instant",
      });
      strip.dataset.ready = "true";
    }
    center();
    const observer = new ResizeObserver(center);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [index, day]);
  if (!day)
    return (
      <EmptyState
        icon={<CalendarDays size={24} />}
        title={future ? "No upcoming matches" : "No results yet"}
      >
        {future
          ? "New fixtures will appear here once scheduled."
          : "Completed scores will appear here."}
      </EmptyState>
    );
  return (
    <>
      <div className="flex items-center gap-2 p-3 border-b border-line">
        <FormaAction
          className="circle disabled:opacity-30"
          aria-label="Matches to the left"
          disabled={!index}
          onClick={() => choose(days[index - 1])}
        >
          <ChevronLeft size={17} />
        </FormaAction>
        <div className="day-strip" ref={rail}>
          {days.map((key, i) => (
            <FormaAction
              key={key}
              tooltip={date(key)}
              className={i === index ? "on" : ""}
              aria-pressed={i === index}
              onClick={() => choose(key)}
            >
              <span className="block text-xs font-medium">
                {date(key, { weekday: "short" })}
              </span>
              {date(key, { month: "short", day: "numeric" })}
            </FormaAction>
          ))}
        </div>
        <FormaAction
          className="circle disabled:opacity-30"
          aria-label="Matches to the right"
          disabled={index === days.length - 1}
          onClick={() => choose(days[index + 1])}
        >
          <ChevronRight size={17} />
        </FormaAction>
      </div>
      <div
        key={day}
        className="day-games"
        role="region"
        aria-label={title + " · " + date(day)}
        tabIndex={0}
      >
        {visible.map((key, i) => (
          <Fragment key={key}>
            {i > 0 && (
              <div className="match-date">
                {date(key, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </div>
            )}
            {groups[key].map((match) => (
              <div
                ref={revealOnEntry}
                className="match"
                onClick={
                  onGame
                    ? (e) => {
                        if (
                          !e.target.closest("button,a,form,input,select,label")
                        )
                          onGame(match);
                      }
                    : undefined
                }
                key={[match.competition, match.date, match.teams[0].id].join(
                  "-",
                )}
              >
                {match.competition && (
                  <small className="mb-3">{match.competition}</small>
                )}
                <div
                  className="scoreline"
                  role={onGame ? "button" : undefined}
                  tabIndex={onGame ? 0 : undefined}
                  style={onGame ? { cursor: "pointer" } : undefined}
                  onKeyDown={
                    onGame
                      ? (e) => {
                          if (["Enter", " "].includes(e.key)) {
                            e.preventDefault();
                            onGame(match);
                          }
                        }
                      : undefined
                  }
                >
                  {match.teams.map((team) => (
                    <div
                      key={team.id}
                      className={
                        "side " +
                        (team.win ? "font-bold" : match.done ? "muted" : "")
                      }
                    >
                      <ClubCrest team={team} size={25} />
                      <span>{team.name}</span>
                    </div>
                  ))}
                  <b className="score">
                    <Badge>
                      {scored(match) ? score(match) : kickoff(match, hour12)}
                    </Badge>
                  </b>
                </div>
                {(scored(match) || updating(match)) && (
                  <small data-state={match.state}>
                    {scored(match)
                      ? matchLabel(match, hour12)
                      : "Score updating…"}
                  </small>
                )}
                {renderActions?.(match)}
                {match.note && <small>{match.note}</small>}
                {future && (
                  <Reminder
                    game={match}
                    competition={match.competition || competition}
                  />
                )}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </>
  );
}

export function MatchList({
  onGame,
  renderActions,
  hour12,
  games,
  future,
  competition,
  clubs,
  filter: clubFilter,
  setFilter: setClubFilter,
}) {
  const { minutes } = useMatchOptions();
  const [localFilter, setLocalFilter] = useState("");
  const filter = clubFilter ?? localFilter;
  const setFilter = setClubFilter ?? setLocalFilter;
  const title = clubs
    ? future
      ? tr("Up next")
      : tr("Past games")
    : future
      ? tr("Fixtures")
      : tr("Results");
  const list = games.filter((g) => (future ? pending(g) : g.done));
  const options =
    clubs ||
    Object.values(
      Object.fromEntries(list.flatMap((g) => g.teams.map((t) => [t.id, t]))),
    );
  const active = options.some((t) => t.id === filter) ? filter : "";
  const matches = list.filter(
    (g) => !active || g.teams.some((t) => t.id === active),
  );
  // Group by local calendar day so late kickoffs land under the right date.
  const groups = Object.groupBy(matches, (g) =>
    new Date(g.date).toDateString(),
  );
  const days = Object.keys(groups);

  return (
    <section className="min-w-0">
      <div className="match-tools">
        <h3>{title}</h3>
        {options.length > 0 && (
          <Dropdown
            label={"Filter " + title + " by club"}
            value={active}
            onChange={setFilter}
            options={[
              { id: "", name: "All clubs" },
              ...[...options].sort((a, b) => a.name.localeCompare(b.name)),
            ]}
          />
        )}
      </div>
      <div className={clubs ? "card" : "card match-panel"}>
        <MatchDay
          key={title + active}
          {...{
            days,
            groups,
            hour12,
            competition,
            future,
            title,
            onGame,
            renderActions,
          }}
        />
      </div>
      {clubs && future && matches.length > 0 && (
        <small className="mt-3">
          Alerts run while Ludos is open, {minutes} minutes before kickoff.
        </small>
      )}
    </section>
  );
}
