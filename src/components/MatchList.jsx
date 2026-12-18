import { Action as FormaAction } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { scrollBehavior } from "../utils/motion.js";
import { Reminder } from "./Reminder.jsx";
import { date, time } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

function MatchDay({ days, groups, hour12, competition, future, title }) {
  const [selected, choose] = useState(future ? days[0] : days.at(-1));
  const index = days.includes(selected)
    ? days.indexOf(selected)
    : future
      ? 0
      : days.length - 1;
  const day = days[index];
  const rail = useRef(null);
  useLayoutEffect(() => {
    const strip = rail.current;
    if (!strip) return;
    const item = strip.children[index];
    strip.scrollTo({
      left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2,
      behavior: strip.dataset.ready ? scrollBehavior() : "instant",
    });
    strip.dataset.ready = "true";
  }, [index]);
  if (!day)
    return (
      <p>{future ? "No upcoming matches scheduled." : "No results yet."}</p>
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
              key={key} tooltip={date(key)}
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
        {groups[day].map((match) => (
          <div
            className="match"
            key={[match.competition, match.date, match.teams[0].id].join("-")}
          >
            {match.competition && (
              <small className="mb-3">{match.competition}</small>
            )}
            <div className="scoreline">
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
              <b className="score on">
                {future
                  ? match.timeTBD
                    ? "TBD"
                    : time(match.date, hour12)
                  : match.teams.map((t) => t.score).join(" – ")}
              </b>
            </div>
            {match.note && <small>{match.note}</small>}
            {future && (
              <Reminder
                game={match}
                competition={match.competition || competition}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export function MatchList({ hour12, games, future, competition, clubs }) {
  const [filter, setFilter] = useState("");
  const title = clubs
    ? future
      ? "Up next"
      : "Past games"
    : future
      ? "Fixtures"
      : "Results";
  const list = games.filter((g) => g.done !== future);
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
        <Dropdown
          label={"Filter " + title + " by club"}
          value={active}
          onChange={setFilter}
          options={[
            { id: "", name: "All clubs" },
            ...[...options].sort((a, b) => a.name.localeCompare(b.name)),
          ]}
        />
      </div>
      <div className={clubs ? "card" : "card match-panel"}>
        <MatchDay
          key={title + active}
          {...{ days, groups, hour12, competition, future, title }}
        />
      </div>
      {clubs && future && matches.length > 0 && (
        <small className="mt-3">
          Alerts run while Ludos is open, 15 minutes before kickoff.
        </small>
      )}
    </section>
  );
}
