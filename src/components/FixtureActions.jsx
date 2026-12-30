import { MatchButton } from "./MatchButton.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { MatchStatus, RetryScore } from "./MatchStatus.jsx";
import { Star } from "lucide-react";
import "../pages/my-clubs/fixtures.css";
// Join local stars and predictions to the latest fixtures, keeping prediction locks tied to kickoff.
import { Action, Loading } from "@anish-thapa4/forma";
import { competitionNames, codes } from "../data/competitions.mjs";
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState } from "react";
import { score, scored } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/appEvents.js";
import { fixtureMeta, resolveFixture } from "../utils/season/predictions.mjs";
const ScorePick = lazy(() => import("./ScorePick.jsx"));
const PredictionHub = lazy(() => import("./PredictionHub.jsx"));
const FixtureCalendar = lazy(() =>
  import("./CalendarExport.jsx").then((m) => ({ default: m.FixtureCalendar })),
);

function useSaved(key) {
  const [items, set] = useState(() => read(key) ?? []);
  return [
    items,
    (next) => {
      save(key, next);
      set(next);
    },
  ];
}
/**
 * Resolves fixture stars against current schedules and loads score controls on demand.
 * Keeps prediction locks tied to kickoff time and caps stored stars at 50 by evicting the oldest past fixture.
 * @param props
 */
export function useFixtures(data, saved, hour12) {
  const [stars, setStars] = useSaved("starredFixtures");
  function resolve(item) {
    const i = codes.indexOf(item.code);
    const game = resolveFixture(data[i], item);
    return (
      game && { ...game, competitionIndex: i, competition: competitionNames[i] }
    );
  }
  const sorted = stars
    .map((item) => ({ item, game: resolve(item) }))
    .sort(
      (a, b) =>
        Date.parse(a.game?.date ?? a.item.date) -
        Date.parse(b.game?.date ?? b.item.date),
    );
  const oldest = sorted.find(
    ({ game, item }) => Date.parse(game?.date ?? item.date) < Date.now(),
  );
  function unstar(item) {
    setStars(stars.filter((s) => s.id !== item.id));
  }
  const predictions = (
    <Suspense fallback={null}>
      <PredictionHub data={data} primary={saved[0]} />
    </Suspense>
  );
  const summary = (
    <>
      {stars.length > 0 && (
        <section className="card p-4 mb-5">
          <h2 className="flex gap-2 items-center">
            <Star size={19} fill="var(--accent)" />
            Starred matches
          </h2>
          <div
            className="starred-games"
            role="region"
            aria-label="Starred fixtures"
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
                      Unstar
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
    const star = stars.find((s) => s.id === item.id);
    const full = !star && stars.length >= 50 && !oldest;
    return (
      <>
        <div className="fixture-tools schedule-actions">
          {!game.done && Date.parse(game.date) > Date.now() && (
            <Action
              className="circle"
              aria-label={tr(
                star ? "Unstar" : full ? "50 stars saved" : "Star",
              )}
              disabled={full}
              aria-pressed={!!star}
              onClick={() => {
                if (star) return unstar(star);
                const keep =
                  stars.length >= 50
                    ? stars.filter((s) => s !== oldest.item)
                    : stars;
                setStars([...keep, item]);
                trackEvent("fixture_starred");
              }}
            >
              <Star size={17} fill={star ? "currentColor" : "none"} />
            </Action>
          )}
          {reminder}
          <Suspense fallback={null}>
            <ScorePick game={game} feed={feed} />
          </Suspense>
        </div>
      </>
    );
  }
  return { summary, predictions, renderActions };
}
