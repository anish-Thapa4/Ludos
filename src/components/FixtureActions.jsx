import { MatchButton } from "./MatchButton.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { MatchStatus, RetryScore } from "./MatchStatus.jsx";
import { Star } from "lucide-react";
import "../pages/my-clubs/fixtures.css";
// Join local stars and predictions to the latest fixtures, keeping prediction locks tied to kickoff.
import { Loading } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { lazy, Suspense } from "react";
import { score, scored } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { fixtureMeta } from "../utils/season/predictions.mjs";
import { useStars } from "./useStars.jsx";
const ScorePick = lazy(() => import("./ScorePick.jsx"));
const FixtureCalendar = lazy(() =>
  import("./CalendarExport.jsx").then((m) => ({ default: m.FixtureCalendar })),
);

export function useFixtures(data, hour12) {
  const { sorted, unstar, starButton } = useStars(data);
  const summary = (
    <>
      {sorted.length > 0 && (
        <section className="card p-4 mb-5">
          <h2 className="flex gap-2 items-center">
            <Star size={19} fill="var(--accent)" />
            {tr("Starred matches")}
          </h2>
          <a className="text-label" href="./planner/?view=starred">
            {tr("Open watchlist")}
          </a>
          <div
            className="starred-games"
            role="region"
            aria-label={tr("Starred matches")}
          >
            {sorted.map(({ item, game }) => {
              return (
                <div key={item.id} className="star-match">
                  {game ? (
                    <MatchButton game={game} className="star-opener">
                      {game.teams.map((t) => (
                        <span key={t.id}>
                          <ClubCrest team={t} size={24} />
                          {t.name}
                        </span>
                      ))}
                      <small>
                        {date(game.date)} ·{" "}
                        {scored(game) && score(game) + " · "}
                        <MatchStatus game={game} hour12={hour12} />
                      </small>
                    </MatchButton>
                  ) : (
                    <span>
                      {item.home} vs {item.away} · {date(item.date)}
                    </span>
                  )}
                  <div className="fixture-tools">
                    <RetryScore game={game} />
                    {game && (
                      <Suspense fallback={<Loading label={tr("Loading…")} />}>
                        <FixtureCalendar game={game} />
                      </Suspense>
                    )}
                    <button className="pill" onClick={() => unstar(item)}>
                      {tr("Unstar")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
  /**
   * Renders star/unstar and prediction controls for a single fixture row inside My Clubs.
   * @param game
   */
  function renderActions(game, reminder) {
    const feed = data[game.competitionIndex];
    const item = fixtureMeta(feed, game);
    if (!item) return null;
    return (
      <div className="fixture-tools schedule-actions">
        {!game.done && Date.parse(game.date) > Date.now() && starButton(item)}
        {reminder}
        <Suspense fallback={null}>
          <ScorePick game={game} feed={feed} />
        </Suspense>
      </div>
    );
  }
  return { summary, renderActions };
}

export default function Starred({ data, hour12 }) {
  return useFixtures(data, hour12).summary;
}
