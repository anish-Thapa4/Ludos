import { MatchButton } from "../../components/MatchButton.jsx";
import { EmptyState, Accordion } from "@anish-thapa4/forma";
// Feature the primary club first and avoid listing a shared fixture twice.
import { revealOnEntry } from "../../utils/motion.js";
import { tr } from "../../utils/i18n.js";
import { stakes } from "../../utils/season/standings.mjs";
import * as standing from "../../data/stats.mjs";
import { ArrowRight, CalendarDays, ChevronRight } from "lucide-react";
import { clubPath, competitionPath } from "../../data/routes.mjs";
import { current } from "../../data/season.js";
import {
  competitionNames,
  date,
  formatPosition,
  color,
} from "../../utils/football.js";
import {
  countdown,
  involves,
  kickoff,
  matchLabel,
  scored,
  score,
  nextGame,
} from "../../utils/matchday.mjs";
import { coverage, europeOnly } from "../../utils/clubs.js";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { Reminder } from "../../components/Reminder.jsx";
import { FormGuide } from "../../components/FormGuide.jsx";
import { GameList } from "./FootballOverview.jsx";

/**
 * Highlighted hero fixture card on Home featuring crests, kickoff countdown or live score, and a reminder action.
 * @param props
 */
function Feature({ game, now, hour12 }) {
  return (
    <div ref={revealOnEntry} className="feature">
      <div className="feature-label">
        {game.competition} · {date(game.date)}
      </div>
      <MatchButton game={game} className="feature-teams">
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
      </MatchButton>
      <Reminder game={game} competition={game.competition} />
    </div>
  );
}

/**
 * Summarizes a followed club's current league position, form guide, movement since last visit, and latest result.
 * @param props
 */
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
          <MatchButton
            game={result}
            className="flex items-center gap-2 text-left"
          >
            <b className={outcome}>{outcome}</b>
            {own.score} – {other.score} vs {other.name} · {matchLabel(result)}
            {own.pens != null && " (" + own.pens + "–" + other.pens + " pens)"}
          </MatchButton>
        ) : (
          tr("No completed matches yet.")
        )}
      </div>
    </div>
  );
}

/**
 * Personalized Home matchday panel prioritizing the primary club and deduplicating shared upcoming fixtures.
 * @param props
 */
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
        <EmptyState title={tr("No upcoming fixtures scheduled.")} />
      )}
      <ClubSummary {...summaries[0]} changes={changes} />
      {other.length > 0 && (
        <>
          <h3>{tr("Also coming up")}</h3>
          <GameList games={other} {...{ hour12, now }} />
        </>
      )}
      {summaries.length > 1 && (
        <Accordion
          items={[
            {
              title:
                "More club results and positions (" +
                (summaries.length - 1) +
                ")",
              content: (
                <div
                  className="scroll-list"
                  role="region"
                  aria-label="Other club results"
                  tabIndex={0}
                >
                  {summaries.slice(1).map((item) => (
                    <ClubSummary
                      key={item.team.id}
                      {...item}
                      changes={changes}
                    />
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}
