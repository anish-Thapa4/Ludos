import { seasonStory } from "../utils/season/story.mjs";
import { current, useArchive } from "../data/season.js";
import { formatPosition } from "../utils/football.js";
/**
 * Compares a club's current points against its points after the same number of matches in the prior archived season.
 * @param props
 */
function Pace({ team, played }) {
  const { feed } = useArchive(team.leagueIndex, current - 1);
  if (!feed?.table.some((t) => t.id === team.id)) return null;
  const { results } = seasonStory(feed.table, feed.games, team.id);
  if (results.length < played) return null;
  const last = results
    .slice(0, played)
    .reduce((sum, r) => sum + (r === "W" ? 3 : r === "D" ? 1 : 0), 0);
  return (
    <small>
      {team.stats[8]} pts vs {last} at this stage last season
    </small>
  );
}

/**
 * Displays a club's approximate position sparkline, streak, upcoming opponent difficulty, and year-over-year pace.
 * @param props
 */
export default function Story({ team, feed }) {
  const { history, played, streak, deduction, next5Count, next5AvgRank } =
    seasonStory(feed.table, feed.games, team.id);

  return (
    <>
      <p>
        {played} played{streak && " · streak " + streak}
        {next5Count > 0 &&
          " · next " +
            next5Count +
            " opponents average " +
            formatPosition(next5AvgRank)}
      </p>
      {played > 0 && (
        <>
          <small>Approximate position history</small>
          <svg
            width="100%"
            height="48"
            viewBox={`0 0 ${Math.max(1, played - 1)} ${feed.table.length}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              points={(played === 1 ? [...history, ...history] : history)
                .map((rank, i) => i + "," + (rank - 0.5))
                .join(" ")}
            />
          </svg>
          <span className="sr-only">
            Positions after each game: {history.map(formatPosition).join(", ")}.
          </span>
          {deduction !== 0 && (
            <p>
              <small>
                Position history is approximate (points deductions/tiebreakers
                not shown).
              </small>
            </p>
          )}
          <Pace team={team} played={played} />
        </>
      )}
    </>
  );
}
