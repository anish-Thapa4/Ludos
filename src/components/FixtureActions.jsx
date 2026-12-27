import { MatchButton } from "./MatchButton.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { MatchStatus, RetryScore } from "./MatchStatus.jsx";
import { Share } from "./Season.jsx";
import { Star, Target } from "lucide-react";
import "../pages/my-clubs/fixtures.css";
// Join local stars and predictions to the latest fixtures, keeping prediction locks tied to kickoff.
import { Loading, Action } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState } from "react";
import { codes } from "../data/competitions.mjs";
import { current } from "../data/season.js";
import { score, scored, scheduleFor, gameKey } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/appEvents.js";
import {
  fixtureId,
  predictionLocked,
  predictionPoints,
} from "../utils/season/predictions.mjs";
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
 * Dialog form for submitting a score prediction; ignores submissions once kickoff locks the match.
 * @param props
 */
function ScoreForm({ game, pick, submit }) {
  const [editing, setEditing] = useState(false);
  if (!editing)
    return (
      <Action
        className="pill"
        onClick={() => {
          trackEvent("prediction_started");
          setEditing(true);
        }}
      >
        {tr(pick ? "Edit prediction" : "Predict")}
      </Action>
    );
  return (
    <form
      className="fixture-tools prediction-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (predictionLocked(game)) return;
        const form = new FormData(e.currentTarget);
        submit(Number(form.get("home")), Number(form.get("away")));
        setEditing(false);
      }}
    >
      {["home", "away"].map((side, i) => (
        <input
          key={side}
          name={side}
          placeholder={tr(i ? "Away" : "Home")}
          aria-label={game.teams[i].name + " predicted goals"}
          type="number"
          inputMode="numeric"
          required
          min="0"
          max="20"
          defaultValue={i ? pick?.pickAway : pick?.pickHome}
        />
      ))}
      <button className="pill">{tr("Save")}</button>
      <Action className="pill" onClick={() => setEditing(false)}>
        {tr("Cancel")}
      </Action>
    </form>
  );
}
/**
 * Joins persisted fixture stars and score predictions against current schedules and renders their summary and row actions.
 * Keeps prediction locks tied to kickoff time and caps stored stars at 50 by evicting the oldest past fixture.
 * @param props
 */
export function useFixtures(data, saved, hour12) {
  const [stars, setStars] = useSaved("starredFixtures");
  const [picks, setPicks] = useSaved("predictions");
  const schedule = scheduleFor(data, [
    ...saved,
    ...stars.map((s) => s.homeId),
    ...picks.map((p) => p.homeId),
  ]);
  const meetings = new Map(),
    metadata = new Map();
  for (const game of schedule) {
    if (data[game.competitionIndex].file) continue;
    const code = codes[game.competitionIndex];
    const [home, away] = game.teams;
    const key = fixtureId(code, current, game);
    const pair = meetings.get(key) ?? [];
    const id = fixtureId(code, current, game, pair.length);
    metadata.set(gameKey(game), {
      id,
      code,
      season: current,
      homeId: home.id,
      awayId: away.id,
      home: home.name,
      away: away.name,
      date: game.date,
    });
    pair.push(game);
    meetings.set(key, pair);
  }
  /**
   * Matches a saved fixture reference back to its live schedule entry, disambiguating repeat meetings by date.
   * @param item
   */
  function resolve(item) {
    const pair = meetings.get(item.id.replace(/:\d+$/, ":0"));
    return pair?.length === 1
      ? pair[0]
      : pair?.find((g) => g.date === item.date);
  }
  const results = new Map();
  for (const p of picks) {
    const game = resolve(p);
    if (game)
      results.set(gameKey(game), {
        ...p,
        date: game.date,
        points: predictionPoints({ home: p.pickHome, away: p.pickAway }, game),
      });
  }
  const settled = [...results.values()]
    .filter((p) => p.points !== null)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const miss = settled.findIndex((p) => !p.points);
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
  const seasonPicks = picks.filter((p) => p.season === current);
  const predictions = (
    <section className="card p-4 prediction-hub">
      <h2 className="flex items-center gap-2">
        <Target size={20} />
        Season predictions
      </h2>
      <p>
        {settled.reduce((sum, p) => sum + p.points, 0)} pts · Current streak{" "}
        {miss < 0 ? settled.length : miss}
      </p>
      <small>
        Choose Predict under an upcoming match. Picks lock at kickoff.
      </small>
      {seasonPicks.length > 0 && (
        <details>
          <summary className="cursor-pointer py-3 font-semibold">
            My picks ({seasonPicks.length})
          </summary>
          {seasonPicks.map((p) => (
            <p key={p.id}>
              {p.home} {p.pickHome} – {p.pickAway} {p.away}
            </p>
          ))}
          <Share
            label="Share predictions"
            className="pill"
            message={seasonPicks
              .map(
                (p) =>
                  p.home + " " + p.pickHome + " – " + p.pickAway + " " + p.away,
              )
              .join("\n")}
          />
        </details>
      )}
    </section>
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
  function renderActions(game) {
    const key = gameKey(game),
      item = metadata.get(key);
    if (!item) return null;
    const pick = results.get(key);
    const star = stars.find((s) => s.id === item.id);
    const full = !star && stars.length >= 50 && !oldest;
    return (
      <>
        <div className="fixture-tools">
          {!game.done && Date.parse(game.date) > Date.now() && (
            <button
              className="pill"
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
              {star ? "★ Unstar" : full ? "50 stars saved" : "☆ Star"}
            </button>
          )}
          {!predictionLocked(game) && (
            <ScoreForm
              game={game}
              pick={pick}
              submit={(pickHome, pickAway) => {
                if (!picks.some((p) => p.id === item.id))
                  trackEvent("prediction_made");
                setPicks([
                  ...picks.filter((p) => p.id !== item.id),
                  { ...item, pickHome, pickAway },
                ]);
              }}
            />
          )}
        </div>
        {pick && (
          <small>
            Prediction {pick.pickHome}–{pick.pickAway}
            {pick.points !== null && " · " + pick.points + " pts"}
          </small>
        )}
      </>
    );
  }
  return { summary, predictions, renderActions };
}
