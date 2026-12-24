// A win projects a one-goal margin. Keep the original rank as the final tie-breaker.
import { rows } from "./standings.mjs";
import { fixtureId } from "./predictions.mjs";
export function simulate(table, fixtures, picks, code = "", season = "") {
  const r = rows(table);
  const byId = Object.fromEntries(r.map((x) => [x.id, x]));
  fixtures.forEach((g, i) => {
    const pick = picks[fixtureId(code, season, g, i)] || picks[i];
    if (!pick) return;
    const [h, a] = g.teams.map((t) => byId[t.id]);
    if (!h || !a) return;
    const [hs, as] = pick === "H" ? [1, 0] : pick === "A" ? [0, 1] : [0, 0];
    h.played++;
    a.played++;
    h.gf += hs;
    h.ga += as;
    a.gf += as;
    a.ga += hs;
    h.gd = h.gf - h.ga;
    a.gd = a.gf - a.ga;
    if (hs > as) {
      h.pts += 3;
      h.w++;
      a.l++;
    } else if (as > hs) {
      a.pts += 3;
      a.w++;
      h.l++;
    } else {
      h.pts++;
      a.pts++;
      h.d++;
      a.d++;
    }
  });
  return r
    .sort(
      (x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.rank - y.rank,
    )
    .map((x, i) => ({ ...x, projectedRank: i + 1 }));
}
