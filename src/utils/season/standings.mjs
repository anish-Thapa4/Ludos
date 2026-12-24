// The saved standings array follows ESPN column order. Convert display values once before doing arithmetic.
export const numberOrZero = (v) => Number(v) || 0;
export const rows = (table = []) =>
  table.map((t) => ({
    id: t.id,
    name: t.name,
    zone: t.zone || "",
    rank: numberOrZero(t.stats[0]),
    played: numberOrZero(t.stats[1]),
    w: numberOrZero(t.stats[2]),
    d: numberOrZero(t.stats[3]),
    l: numberOrZero(t.stats[4]),
    gf: numberOrZero(t.stats[5]),
    ga: numberOrZero(t.stats[6]),
    gd: numberOrZero(t.stats[7]),
    pts: numberOrZero(t.stats[8]),
    form: t.form || [],
  }));
export const scheduled = (g) =>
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
