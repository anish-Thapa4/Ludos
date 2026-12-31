import { MatchStatus, RetryScore } from "../../components/MatchStatus.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
// Upcoming matchday and recent results for visitors without saved clubs.
import { revealOnEntry } from "../../utils/motion.js";
import { tr } from "../../utils/i18n.js";
import { useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { EmptyState, Action } from "@anish-thapa4/forma";
import { date } from "../../utils/football.js";
import {
  gameKey,
  matchLabel,
  scored,
  localDay,
  nextMatchday,
} from "../../utils/matchday.mjs";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { Reminder } from "../../components/Reminder.jsx";

/**
 * Renders one matchday row with club crests, live/final scores, and a reminder button for upcoming games.
 * @param props
 */
export function MatchRow({ game, hour12, now }) {
  return (
    <div ref={revealOnEntry} className="day-row">
      <MatchButton game={game} className="text-left grow min-w-0">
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
      </MatchButton>
      <div className="day-time" data-state={game.state}>
        <MatchStatus game={game}>{matchLabel(game, hour12, now)}</MatchStatus>
        <RetryScore game={game} />
        {!game.done && <Reminder game={game} competition={game.competition} />}
      </div>
    </div>
  );
}

/**
 * Displays a scrollable list of match rows with an expandable show-all toggle when exceeding `limit`.
 * @param props
 */
export function GameList({ games, hour12, now, limit = 4, label = "Matches" }) {
  const [all, expand] = useState(false);
  return (
    <>
      <div
        className="scroll-list overflow-x-hidden"
        role="region"
        aria-label={tr(label)}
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

/**
 * Home matchday overview shown when the visitor has not followed any clubs yet.
 * @param props
 */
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
          label={today ? "Today’s matches" : "Next matchday"}
          games={fixtures}
          {...{ hour12, now }}
        />
      ) : (
        <EmptyState
          icon={<img src="./football.svg" width="26" height="26" alt="" />}
          title="No upcoming matches scheduled."
        >
          Check the final standings and latest scores.
        </EmptyState>
      )}
      {results.length > 0 && (
        <>
          <h3>{tr("Latest results")}</h3>
          <GameList
            label="Latest results"
            games={results}
            {...{ hour12, now }}
          />
        </>
      )}
    </section>
  );
}
