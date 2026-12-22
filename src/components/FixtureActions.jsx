import { useState } from "react";
import { codes } from "../data/competitions.mjs";
import { current } from "../data/season.js";
import { scheduleFor, gameKey } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/analytics.mjs";
import {
  fixtureId,
  predictionLocked,
  predictionPoints,
} from "../utils/season.mjs";
import { calendar } from "../utils/calendar.mjs";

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
function ScoreForm({ game, pick, submit }) {
  return (
    <form
      className="fixture-tools"
      onSubmit={(e) => {
        e.preventDefault();
        if (predictionLocked(game)) return;
        const form = new FormData(e.currentTarget);
        submit(Number(form.get("home")), Number(form.get("away")));
      }}
    >
      {["home", "away"].map((side, i) => (
        <input
          key={side}
          name={side}
          aria-label={game.teams[i].name + " predicted goals"}
          type="number"
          inputMode="numeric"
          required
          min="0"
          max="20"
          defaultValue={i ? pick?.pickAway : pick?.pickHome}
        />
      ))}
      <button className="pill">Save</button>
    </form>
  );
}
function download(text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "ludos-fixture.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  trackEvent("calendar_export");
}
export function useFixtures(data, saved) {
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
  const summary = (
    <>
      {picks.some((p) => p.season === current) && (
        <p className="mb-5">
          Season predictions · {settled.reduce((sum, p) => sum + p.points, 0)}{" "}
          pts · Current streak {miss < 0 ? settled.length : miss}
        </p>
      )}
      {stars.length > 0 && (
        <section className="card p-4 mb-5">
          <h2>Starred</h2>
          {sorted.map(({ item, game }) => {
            const file =
              game && calendar([game], game.teams, current, document.baseURI);
            return (
              <div key={item.id} className="fixture-tools">
                <span>
                  {item.home} vs {item.away} · {date(game?.date ?? item.date)}
                </span>
                {!!file?.count && (
                  <button className="pill" onClick={() => download(file.text)}>
                    Add to calendar
                  </button>
                )}
                <button className="pill" onClick={() => unstar(item)}>
                  Unstar
                </button>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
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
  return { summary, renderActions };
}
