import { ClubFeedLink } from "../../components/ClubFeedLink.jsx";
import { VisitChanges } from "../../components/VisitChanges.jsx";
import {
  MatchStatus,
  RetryScore,
  useUnavailable,
} from "../../components/MatchStatus.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
import { EmptyState } from "@anish-thapa4/forma";
import {
  groupPath as internationalPath,
  worldLabel,
  isWorld,
} from "../international/editions.js";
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
  gameKey,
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
import { MatchRow } from "./FootballOverview.jsx";

/**
 * Highlighted hero fixture card on Home featuring crests, kickoff countdown or live score, and a reminder action.
 * @param props
 */
function Feature({ game, now, hour12 }) {
  const failed = useUnavailable(game);
  return (
    <div
      ref={revealOnEntry}
      className="feature"
      data-live={!failed && game.state === "live"}
    >
      <div className="feature-label">
        {tr(game.competition)} · {date(game.date)}
      </div>
      <MatchButton game={game} className="feature-teams">
        {game.teams.map((team) => (
          <div key={team.id}>
            <ClubCrest team={team} size={56} />
            {team.name}
          </div>
        ))}
        <div className="feature-time" aria-live="polite" aria-atomic="true">
          <time dateTime={game.date}>
            {scored(game) ? score(game) : kickoff(game, hour12)}
          </time>
          <span data-state={failed ? "offline" : game.state}>
            <MatchStatus game={game}>
              {scored(game)
                ? matchLabel(game, hour12, now)
                : countdown(game, now)}
            </MatchStatus>
          </span>
        </div>
      </MatchButton>
      <RetryScore game={game} />
      <Reminder game={game} competition={game.competition} />
    </div>
  );
}

/**
 * Summarizes a followed club's current league position, form guide, movement since last visit, and latest result.
 * @param props
 */
function ClubSummary({ team, result }) {
  const country = team.nation;
  const groupPath = country ? internationalPath(team) : "";
  const other = result?.teams.find((t) => t.id !== team.id);
  const own = result?.teams.find((t) => t.id === team.id);
  const outcome = own?.win ? "W" : other?.win ? "L" : "D";
  return (
    <div ref={revealOnEntry} className="club-summary">
      <a href={country ? groupPath + "&team=" + country : clubPath(team)}>
        <ClubCrest team={team} size={26} />
        {team.name}
        <ChevronRight size={15} />
      </a>
      {!country && coverage(team) === europeOnly && <small>{europeOnly}</small>}
      <a
        className="home-rank"
        href={country ? groupPath : competitionPath(team.leagueIndex, current)}
      >
        <span>
          <small>
            {country
              ? isWorld(team.edition)
                ? worldLabel(team.edition)
                : "Nations League · " + tr("Group") + " " + team.group
              : competitionNames[team.leagueIndex]}
          </small>
          <span
            className="rank-place"
            style={{ "--zone": country ? "var(--line)" : color(team.zone) }}
          >
            {country && !team.rank ? (
              tr("Matches")
            ) : (
              <>
                {" "}
                {formatPosition(
                  country ? team.rank : standing.rank(team),
                )} · {country ? team.points : standing.points(team)} {tr("Pts")}
              </>
            )}
          </span>
        </span>
        <FormGuide team={team} />
      </a>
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
 * Show the next shared matchday when following nations and retain the primary club preference for club-only dashboards.
 * @param props
 */
export function YourMatchday({
  nations = [],
  starred,
  data,
  clubs,
  trackedIds,
  changes,
  games,
  now,
  hour12,
}) {
  const summaries = trackedIds.map((id) => {
    const matches = games.filter((g) => involves(g, id));
    return {
      team: clubs[id][0],
      next: nextGame(matches, now),
      result: matches.findLast((g) => g.done),
    };
  });
  summaries.push(...nations);
  const upcoming = [
    ...new Set(summaries.map((s) => s.next).filter(Boolean)),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const featured = nations.length
    ? (nextGame(upcoming, now) ??
      nations
        .map((n) => n.result)
        .filter(Boolean)
        .sort((a, b) => b.date.localeCompare(a.date))[0])
    : (summaries[0].next ?? upcoming[0]);
  const focus =
    summaries.find((row) => row.next === featured || row.result === featured) ??
    summaries[0];
  const primary = focus.team.id;
  const line =
    featured &&
    !featured.national &&
    stakes(data[featured.competitionIndex]?.table, featured);
  const other = upcoming.filter((g) => g !== featured);
  return (
    <>
      <section className="personal-day card" key={primary}>
        <div className="day-heading">
          <div>
            <span className="kicker">
              <CalendarDays size={15} />
              {date(now, { weekday: "long", month: "long", day: "numeric" })}
            </span>
            <h1>{tr("Your matchday")}</h1>
          </div>
          <div className="day-actions">
            {trackedIds.length > 0 && <ClubFeedLink inline />}
            <a
              className="pill club-feed"
              href={
                focus.team.nation ? "./my-clubs/?view=nations" : "./my-clubs/"
              }
            >
              {tr("My Clubs")} <ArrowRight size={15} />
            </a>
          </div>
        </div>
        {featured ? (
          <>
            <Feature game={featured} {...{ now, hour12 }} />
            {line && <p className="stakes">{line}</p>}
          </>
        ) : (
          <EmptyState
            icon={<img src="./football.svg" width="26" height="26" alt="" />}
            title={tr("No upcoming fixtures scheduled.")}
          />
        )}
        <ClubSummary {...focus} />
      </section>
      <div className="day-following">
        <VisitChanges changes={changes} />
        {(other.length > 0 || summaries.length > 1) && (
          <OtherClubs
            summaries={summaries.filter((item) => item !== focus)}
            games={other}
            hour12={hour12}
            now={now}
          />
        )}
        {starred}
      </div>
    </>
  );
}

function OtherClubs({ summaries, games, hour12, now }) {
  const mixed = summaries.some((item) => item.team.nation);
  const heading = tr(mixed ? "Other teams" : "Other Clubs");
  return (
    <section className="card p-4 other-clubs">
      <h2>{heading}</h2>
      <div
        className="club-scroll"
        role="region"
        aria-label={heading}
        tabIndex={0}
      >
        {games.length > 0 && (
          <h3 className="text-label text-muted">{tr("Coming Up")}</h3>
        )}
        {games.map((game) => (
          <MatchRow key={gameKey(game)} {...{ game, hour12, now }} />
        ))}
        {summaries.length > 0 && (
          <div className="more-summaries">
            <h3 className="text-label text-muted">
              {tr(mixed ? "Latest results" : "Other club results")}
            </h3>
            {summaries.map((item) => (
              <ClubSummary key={item.team.id} {...item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
