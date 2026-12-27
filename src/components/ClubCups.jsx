import { revealOnEntry } from "../utils/motion.js";
import { tr } from "../utils/i18n.js";
import { updating, matchLabel, score, scored } from "../utils/matchday.mjs";
import { MatchContext } from "./MatchStatus.jsx";
import { useMatchOptions } from "./Reminder.jsx";
import { createContext, useContext, useMemo } from "react";
import { ChevronRight, Trophy } from "lucide-react";
import { competitionNames, cups } from "../data/competitions.mjs";
import { competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import { rounds } from "../utils/rounds.mjs";
import { date } from "../utils/football.js";

const CupContext = createContext({});

/**
 * Indexes current-season knockout ties per club and competition, preferring live or next scheduled fixtures.
 * Uses the same round labels and phase exclusions as the Bracket component.
 * @param data
 */
function cupIndex(data) {
  const byTeam = {};
  for (const id of cups) {
    if (data[id]?.year !== current) continue;
    for (const [round, games] of Object.entries(rounds(data[id]))) {
      for (const game of games) {
        for (const team of game.teams) {
          const ties = (byTeam[team.id] ??= {});
          const previous = ties[id]?.game;
          if (
            !previous ||
            game.state === "live" ||
            (previous.done
              ? !game.done || game.date > previous.date
              : !game.done && game.date < previous.date)
          )
            ties[id] = { id, round, game };
        }
      }
    }
  }
  return byTeam;
}

/**
 * Provides the memoized club-to-cup-ties lookup index to descendant club cards and summaries.
 * @param props
 */
export function CupProvider({ data, children }) {
  const index = useMemo(() => cupIndex(data), [data]);
  return <CupContext value={index}>{children}</CupContext>;
}

/**
 * Displays a club's active or latest current-season cup ties linked directly to each knockout bracket.
 * @param props
 */
export function ClubCups({ team, empty = null, compact = false }) {
  const index = useContext(CupContext);
  const { live } = useContext(MatchContext);
  const { hour12 } = useMatchOptions();
  const ties = Object.values(index[team.id] ?? {}).sort(
    (a, b) =>
      Number(a.game.done) - Number(b.game.done) ||
      (a.game.done ? -1 : 1) * a.game.date.localeCompare(b.game.date),
  );
  if (team.archived || !ties.length) return empty;
  return (
    <section
      className={compact ? "cup-links" : "club-cups"}
      aria-label={team.name + " cup ties"}
    >
      {!compact && (
        <h4 aria-level={compact ? 3 : 2}>
          <Trophy size={15} /> {tr("Cup ties this season")}
        </h4>
      )}
      {ties.map(({ id, round, game }) => {
        const [home, away] = game.teams;
        const [club, opponent] =
          team.id === home.id ? [home, away] : [away, home];
        const unavailable =
          live.failedFeeds.has(id) && (updating(game) || game.state === "live");
        const result = unavailable
          ? "Score unavailable"
          : game.done
            ? (round === "Final" && club.win ? "Won" : matchLabel(game)) +
              " " +
              club.score +
              "–" +
              opponent.score
            : (scored(game)
                ? score(game, [club, opponent])
                : date(game.date, { month: "short", day: "numeric" })) +
              " · " +
              matchLabel(game, hour12);
        const detail = round + " · " + result + " vs " + opponent.name;
        return (
          <a
            ref={revealOnEntry}
            key={id}
            href={competitionPath(id, current, true)}
            title={detail}
          >
            {compact ? (
              <>
                <Trophy size={13} />
                {competitionNames[id]}
                {!game.done && scored(game) && " · " + result}
              </>
            ) : (
              <>
                <span>
                  <b>{competitionNames[id]}</b>
                  <small>
                    {round} · {opponent.name}
                  </small>
                  {game.done && game.note && <small>{game.note}</small>}
                </span>
                <strong data-state={unavailable ? "offline" : game.state}>
                  {result}
                </strong>
                <ChevronRight size={15} />
              </>
            )}
          </a>
        );
      })}
    </section>
  );
}
