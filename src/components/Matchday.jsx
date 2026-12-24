import { revealOnEntry } from "../utils/motion.js";
import { tr } from "../utils/i18n.js";
import { stakes } from "../utils/season/standings.mjs";
import * as standing from "../data/stats.mjs";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronRight, Plus } from "lucide-react";
import { Action } from "@anish-thapa4/forma";
import { clubPath, competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import {
  competitionNames,
  date,
  formatPosition,
  color,
} from "../utils/football.js";
import {
  countdown,
  gameKey,
  involves,
  kickoff,
  matchLabel,
  scored,
  score,
  localDay,
  nextGame,
  nextMatchday,
} from "../utils/matchday.mjs";
import { coverage, europeOnly } from "../utils/clubs.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { Reminder } from "./Reminder.jsx";
import { FormGuide } from "./FormGuide.jsx";

function MatchRow({ game, hour12, now }) {
  return (
    <div ref={revealOnEntry} className="day-row">
      <div>
        <small>
          {game.competition} · {date(game.date)}
        </small>
        {game.teams.map((team) => (
          <div key={team.id} className="demo-team" data-win={team.win}>
            <ClubCrest team={team} size={20} />
            <span>{team.name}</span>
            {scored(game) && <b>{team.score}</b>}
          </div>
        ))}
      </div>
      <div className="day-time" data-state={game.state}>
        {matchLabel(game, hour12, now)}
        {!game.done && <Reminder game={game} competition={game.competition} />}
      </div>
    </div>
  );
}

function GameList({ games, hour12, now, limit = 4 }) {
  const [all, expand] = useState(false);
  return (
    <>
      <div
        className="scroll-list"
        role="region"
        aria-label={tr("Matches")}
        tabIndex={0}
      >
        {games.slice(0, all ? undefined : limit).map((game) => (
          <MatchRow key={gameKey(game)} {...{ game, hour12, now }} />
        ))}
      </div>
      {games.length > limit && (
        <Action
          className="list-toggle"
          aria-expanded={all}
          onClick={() => expand(!all)}
        >
          {all
            ? tr("Show fewer")
            : tr("Show all") + " " + games.length + " " + tr("matches")}
        </Action>
      )}
    </>
  );
}

export function FootballOverview({
  games,
  hour12,
  now,
  openPicker,
  onboarding,
}) {
  const fixtures = nextMatchday(games, now);
  const today = fixtures.length && localDay(fixtures[0].date) === localDay(now);
  const results = games
    .filter((g) => g.done && localDay(g.date) !== localDay(fixtures[0]?.date))
    .reverse()
    .slice(0, 3);
  const Heading = onboarding ? "h2" : "h1";
  return (
    <section className="overview card">
      <div className="day-heading">
        <div>
          <span className="kicker">
            <CalendarDays size={15} />{" "}
            {fixtures.length
              ? date(fixtures[0].date, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
              : tr("Football overview")}
          </span>
          <Heading>
            {today
              ? tr("Today’s matches")
              : fixtures.length
                ? tr("Next matchday")
                : tr("Season round-up")}
          </Heading>
        </div>
        {!onboarding && (
          <Action className="pill on" onClick={openPicker}>
            <Plus size={15} /> {tr("Track a club")}
          </Action>
        )}
      </div>
      {fixtures.length ? (
        <GameList
          key={fixtures[0].date}
          games={fixtures}
          {...{ hour12, now }}
        />
      ) : (
        <p>
          No upcoming matches scheduled. Check the final standings and latest
          scores.
        </p>
      )}
      {results.length > 0 && (
        <>
          <h3>{tr("Latest results")}</h3>
          <GameList games={results} {...{ hour12, now }} />
        </>
      )}
    </section>
  );
}

function Feature({ game, now, hour12 }) {
  return (
    <div ref={revealOnEntry} className="feature">
      <div className="feature-label">
        {game.competition} · {date(game.date)}
      </div>
      <div className="feature-teams">
        {game.teams.map((team) => (
          <div key={team.id}>
            <ClubCrest team={team} size={56} />
            {team.name}
          </div>
        ))}
        <div className="feature-time">
          <time dateTime={game.date}>
            {scored(game) ? score(game) : kickoff(game, hour12)}
          </time>
          <span data-state={game.state}>
            {scored(game)
              ? matchLabel(game, hour12, now)
              : countdown(game, now)}
          </span>
        </div>
      </div>
      <Reminder game={game} competition={game.competition} />
    </div>
  );
}

function ClubSummary({ team, changes, result }) {
  const change = changes.find((c) => c.id === team.leagueIndex + "-" + team.id);
  const other = result?.teams.find((t) => t.id !== team.id);
  const own = result?.teams.find((t) => t.id === team.id);
  const outcome = own?.win ? "W" : other?.win ? "L" : "D";
  return (
    <div ref={revealOnEntry} className="club-summary">
      <a href={clubPath(team)}>
        <ClubCrest team={team} size={26} />
        {team.name}
        <ChevronRight size={15} />
      </a>
      {coverage(team) === europeOnly && <small>{europeOnly}</small>}
      <a
        className="home-rank"
        href={competitionPath(team.leagueIndex, current)}
      >
        <span>
          <small>{competitionNames[team.leagueIndex]}</small>
          <span className="rank-place" style={{ "--zone": color(team.zone) }}>
            {formatPosition(standing.rank(team))} · {standing.points(team)} pts
          </span>
        </span>
        <FormGuide team={team} />
      </a>
      {change && (
        <small className="movement">
          Since your last visit · {change.rank} · {change.points}
        </small>
      )}
      <div className="last-score">
        <small>
          {tr("Last result")}
          {result &&
            " · " +
              date(result.date, { month: "short", day: "numeric" }) +
              " · " +
              result.competition}
        </small>
        {result ? (
          <div>
            <b className={outcome}>{outcome}</b>
            {own.score} – {other.score} vs {other.name} · {matchLabel(result)}
            {own.pens != null && " (" + own.pens + "–" + other.pens + " pens)"}
          </div>
        ) : (
          tr("No completed matches yet.")
        )}
      </div>
    </div>
  );
}

export function YourMatchday({
  data,
  clubs,
  trackedIds,
  changes,
  games,
  now,
  hour12,
}) {
  const [primary] = trackedIds;
  const summaries = trackedIds.map((id) => {
    const matches = games.filter((g) => involves(g, id));
    return {
      team: clubs[id][0],
      next: nextGame(matches, now),
      result: matches.findLast((g) => g.done),
    };
  });
  const upcoming = [
    ...new Set(summaries.map((s) => s.next).filter(Boolean)),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const featured = summaries[0].next ?? upcoming[0];
  const line =
    featured && stakes(data[featured.competitionIndex]?.table, featured);
  const other = upcoming.filter((g) => g !== featured);
  return (
    <section className="personal-day card" key={primary}>
      <div className="day-heading">
        <div>
          <span className="kicker">
            <CalendarDays size={15} />
            {date(now, { weekday: "long", month: "long", day: "numeric" })}
          </span>
          <h1>{tr("Your matchday")}</h1>
        </div>
        <a href="./my-clubs/">
          {tr("My Clubs")} <ArrowRight size={15} />
        </a>
      </div>
      {featured ? (
        <>
          <Feature game={featured} {...{ now, hour12 }} />
          {line && <small>{line}</small>}
        </>
      ) : (
        <p>{tr("No upcoming fixtures scheduled.")}</p>
      )}
      <ClubSummary {...summaries[0]} changes={changes} />
      {other.length > 0 && (
        <>
          <h3>{tr("Also coming up")}</h3>
          <GameList games={other} {...{ hour12, now }} />
        </>
      )}
      {summaries.length > 1 && (
        <details className="more-summaries">
          <summary>
            More club results and positions ({summaries.length - 1})
          </summary>
          <div
            className="scroll-list"
            role="region"
            aria-label="Other club results"
            tabIndex={0}
          >
            {summaries.slice(1).map((item) => (
              <ClubSummary key={item.team.id} {...item} changes={changes} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
