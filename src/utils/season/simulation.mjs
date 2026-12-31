// A win projects a one-goal margin. Keep the original rank as the final tie-breaker.
import { rows } from "./standings.mjs";
import { fixtureId } from "./predictions.mjs";
/**
 * Projects exact personal scores or outcome-only simulations (1-0, 0-1, 0-0).
 * Preserves the original ESPN rank as the final tie-breaker after points, goal difference, and goals scored.
 * @param {Array<object>} table
 * @param {Array<object>} fixtures
 * @param {Record<string, "H" | "D" | "A" | number[]>} picks
 * @param {string} [code]
 * @param {string | number} [season]
 * @returns {Array<object>}
 */
export function simulate(table, fixtures, picks, code = "", season = "") {
  const projection = rows(table);
  const byId = Object.fromEntries(projection.map((x) => [x.id, x]));
  fixtures.forEach((game, i) => {
    const pick = picks[fixtureId(code, season, game, i)] || picks[i];
    if (!pick) return;
    const [home, away] = game.teams.map((t) => byId[t.id]);
    if (!home || !away) return;
    const [homeGoals, awayGoals] = Array.isArray(pick)
      ? pick
      : pick === "H"
        ? [1, 0]
        : pick === "A"
          ? [0, 1]
          : [0, 0];
    home.played++;
    away.played++;
    home.gf += homeGoals;
    home.ga += awayGoals;
    away.gf += awayGoals;
    away.ga += homeGoals;
    home.gd = home.gf - home.ga;
    away.gd = away.gf - away.ga;
    if (homeGoals > awayGoals) {
      home.pts += 3;
      home.w++;
      away.l++;
    } else if (awayGoals > homeGoals) {
      away.pts += 3;
      away.w++;
      home.l++;
    } else {
      home.pts++;
      away.pts++;
      home.d++;
      away.d++;
    }
  });
  return projection
    .sort(
      (x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.rank - y.rank,
    )
    .map((x, i) => ({ ...x, projectedRank: i + 1 }));
}
