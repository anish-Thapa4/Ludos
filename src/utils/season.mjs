// Pure logic for 1.4.1. No DOM, no fetch. Games/table use snapshot shapes.
const n = (v) => Number(v) || 0;
export const rows = (table = []) =>
  table.map((t) => ({
    id: t.id,
    name: t.name,
    zone: t.zone || "",
    rank: n(t.stats[0]),
    played: n(t.stats[1]),
    w: n(t.stats[2]),
    d: n(t.stats[3]),
    l: n(t.stats[4]),
    gf: n(t.stats[5]),
    ga: n(t.stats[6]),
    gd: n(t.stats[7]),
    pts: n(t.stats[8]),
    form: t.form || [],
  }));
const scheduled = (g) =>
  !g.done && (!g.state || g.state === "scheduled") && !g.timeTBD;
// Earliest set of upcoming fixtures where no team appears twice.
export function nextRound(games = []) {
  const seen = new Set(),
    out = [];
  for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!scheduled(g)) continue;
    if (g.teams.some((t) => seen.has(t.id))) {
      if (out.length) break;
      continue;
    }
    g.teams.forEach((t) => seen.add(t.id));
    out.push(g);
  }
  return out;
}
// One provable stakes line, or "". Points-only claims, never tiebreakers.
export function stakes(table, game) {
  const r = rows(table);
  if (!r.length || !scheduled(game)) return "";
  const [home, away] = game.teams.map((t) => r.find((x) => x.id === t.id));
  if (!home || !away) return "";
  const top = r[0],
    lines = [];
  for (const [me, opp] of [
    [home, away],
    [away, home],
  ]) {
    if (me.id !== top.id && me.pts + 3 > top.pts && top.id !== opp.id)
      lines.push(
        `Win could take ${me.name} top, depending on results elsewhere`,
      );
    if (
      me.id === top.id &&
      me.pts - 3 >= Math.max(...r.slice(1).map((x) => x.pts))
    )
      lines.push(`${me.name} stay top whatever happens this round`);
    const zone = r.filter((x) => x.zone && x.zone === me.zone);
    const below = r.find((x) => x.rank > me.rank && x.zone !== me.zone);
    if (me.zone && below && me.pts + 1 > below.pts + 3)
      lines.push(
        `A point keeps ${me.name} in the ${me.zone} places as the table stands`,
      );
    if (Math.abs(me.pts - opp.pts) <= 3 && me.rank > 1)
      lines.push(
        `${me.name} and ${opp.name} are separated by ${Math.abs(me.pts - opp.pts)} point${Math.abs(me.pts - opp.pts) === 1 ? "" : "s"}`,
      );
  }
  return lines[0] || "";
}
// Replay a club's season from final games. Position is approximate
// (unequal games played, deductions, tiebreakers) and must be labelled so.
export function seasonStory(table, games = [], clubId) {
  const ids = rows(table).map((r) => r.id);
  const pts = Object.fromEntries(ids.map((id) => [id, 0]));
  const mine = games
    .filter((g) => g.done && g.teams.some((t) => t.id === clubId))
    .sort((a, b) => a.date.localeCompare(b.date));
  const all = games
    .filter((g) => g.done)
    .sort((a, b) => a.date.localeCompare(b.date));
  const history = [],
    results = [];
  let ai = 0;
  for (const g of mine) {
    while (ai < all.length && all[ai].date <= g.date) {
      const [a, b] = all[ai++].teams,
        sa = n(a.score),
        sb = n(b.score);
      if (pts[a.id] != null) pts[a.id] += sa > sb ? 3 : sa === sb ? 1 : 0;
      if (pts[b.id] != null) pts[b.id] += sb > sa ? 3 : sa === sb ? 1 : 0;
    }
    const me = g.teams.find((t) => t.id === clubId);
    const opp = g.teams.find((t) => t.id !== clubId);
    results.push(
      n(me.score) > n(opp.score)
        ? "W"
        : n(me.score) === n(opp.score)
          ? "D"
          : "L",
    );
    history.push(Object.values(pts).filter((p) => p > pts[clubId]).length + 1);
  }
  let streak = 0;
  for (let i = results.length - 1; i >= 0 && results[i] === results.at(-1); i--)
    streak++;
  const row = rows(table).find((r) => r.id === clubId);
  const next5 = games
    .filter((g) => scheduled(g) && g.teams.some((t) => t.id === clubId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)
    .map(
      (g) =>
        rows(table).find(
          (r) => r.id === g.teams.find((t) => t.id !== clubId)?.id,
        )?.rank,
    )
    .filter(Boolean);
  return {
    history,
    results,
    played: mine.length,
    streak: results.length ? `${streak}${results.at(-1)}` : "",
    deduction: row ? row.pts - (pts[clubId] || 0) : 0,
    next5AvgRank: next5.length
      ? Math.round(next5.reduce((a, b) => a + b, 0) / next5.length)
      : null,
    next5Count: next5.length,
  };
}
// Projected table. picks: {fixtureId: "H"|"D"|"A"}; assumes 1-0/0-0/0-1.
export const fixtureId = (code, season, g, occurrence = 0) =>
  `${code}:${season}:${g.teams[0].id}-${g.teams[1].id}:${occurrence}`;
export function simulate(table, fixtures, picks, code = "", season = "") {
  const r = rows(table).map((x) => ({ ...x }));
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
// Predictions: 3 exact, 1 outcome. Pens never change the score.
export function predictionPoints(pick, game) {
  if (!game?.done) return null;
  const [h, a] = game.teams.map((t) => n(t.score));
  if (pick.home === h && pick.away === a) return 3;
  return Math.sign(pick.home - pick.away) === Math.sign(h - a) ? 1 : 0;
}
export const predictionLocked = (game, now = Date.now()) =>
  !game ||
  game.done ||
  (game.state && game.state !== "scheduled") ||
  game.timeTBD ||
  Date.parse(game.date) <= now;
