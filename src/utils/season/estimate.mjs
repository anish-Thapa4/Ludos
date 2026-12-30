// Independent Poisson goals. Blend the previous season into the opening
// ten games, shrinking small samples toward the competition's scoring rate.
export function resultsBefore(games, date) {
  return games.filter(
    (g) =>
      g.done &&
      g.date.slice(0, 10) < date.slice(0, 10) &&
      g.teams.every((t) => t.score != null && /^\d+$/.test(t.score)),
  );
}
export function estimate(game, games, previous) {
  const past = resultsBefore(games, game.date);
  if (!previous.length && past.length < 50) return null;
  const base = past.length >= 100 ? past : previous.concat(past);
  const mean = (i) =>
    base.reduce((sum, g) => sum + Number(g.teams[i].score), 0) / base.length;
  const home = mean(0),
    away = mean(1),
    average = (home + away) / 2;
  if (!home || !away) return null;
  function strengths(team) {
    function totals(list) {
      const sum = [0, 0, 0];
      for (const g of list) {
        const i = g.teams.findIndex((t) => t.id === team.id);
        if (i === -1) continue;
        sum[0] += Number(g.teams[i].score);
        sum[1] += Number(g.teams[1 - i].score);
        sum[2]++;
      }
      return sum;
    }
    const current = totals(past),
      last = totals(previous);
    const weight = last[2] ? Math.max(0, 10 - current[2]) / last[2] : 0;
    return [0, 1].map(
      (i) =>
        (current[i] + weight * last[i] + 6 * average) /
        ((current[2] + weight * last[2] + 6) * average),
    );
  }
  const [h, a] = game.teams.map(strengths);
  function poisson(rate) {
    const p = [Math.exp(-rate)];
    for (let n = 1; n <= 18; n++) p.push((p[n - 1] * rate) / n);
    return p;
  }
  const left = poisson(home * h[0] * a[1]),
    right = poisson(away * a[0] * h[1]);
  const result = [0, 0, 0];
  left.forEach((p, i) =>
    right.forEach((q, j) => {
      result[1 + Math.sign(j - i)] += p * q;
    }),
  );
  const total = result.reduce((a, b) => a + b);
  return result.map((v) => v / total);
}
