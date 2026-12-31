import assert from "node:assert/strict";
import test from "node:test";
import { pickSummary, picksCSV } from "../src/utils/season/pickInsights.mjs";

test("Unscored predictions are excluded from accuracy, streaks and recent form", () => {
  const history = [null, 3, 1, 0, 1, null, 1, 3, 0].map((points) => ({
    points,
  }));
  const stats = pickSummary(history);
  assert.deepEqual(stats, {
    points: 9,
    streak: 2,
    best: 3,
    accuracy: 71,
    recent: [history[1], history[2], history[3], history[4], history[6]],
  });
  assert.equal(pickSummary([{ points: null }]).accuracy, null);
  assert.equal(pickSummary([{ points: 0 }]).accuracy, 0);
  assert.equal(pickSummary([{ points: 0 }, { points: 1 }]).streak, 0);
});

test("CSV exports quote team names and distinguish a miss from an unresolved pick", () => {
  const pick = {
    season: 2026,
    competition: "Premier League",
    date: "2026-12-31T18:00:00+01:00",
    home: 'North, "United"',
    away: " =FORMULA()",
    pickHome: 0,
    pickAway: 2,
    points: null,
    game: { teams: [{ score: "0" }, { score: "0" }] },
  };
  const [, pending, settled] = picksCSV([pick, { ...pick, points: 0 }]).split(
    "\r\n",
  );
  assert.equal(
    pending,
    `"2026","Premier League","2026-12-31T17:00:00.000Z","North, ""United""","' =FORMULA()","0","2","","",""`,
  );
  assert.match(settled, /"0","0","0"$/);
});
