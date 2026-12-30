// Only use confirmed scores. Missing scores and unfinished games do not
// count as draws or clean sheets.
export function completed(games, ids, before) {
  return games.filter(
    (g) =>
      g.done &&
      (!before || Date.parse(g.date) < Date.parse(before)) &&
      ids.every((id) => g.teams.some((t) => t.id === id)) &&
      g.teams.length === 2 &&
      g.teams.every((t) => /^\d+$/.test(t.score)),
  );
}

export function recordFor(games, id) {
  if (!games.length) return null;
  let goals = 0,
    against = 0,
    clean = 0,
    wins = 0;
  for (const game of games) {
    const side = game.teams[0].id === id ? 0 : 1;
    const gf = Number(game.teams[side].score),
      ga = Number(game.teams[1 - side].score);
    goals += gf;
    against += ga;
    if (ga === 0) clean++;
    const pens = game.teams.map((t) => t.pens);
    if (
      gf > ga ||
      (gf === ga &&
        pens.every((n) => /^\d+$/.test(n)) &&
        Number(pens[side]) > Number(pens[1 - side]))
    )
      wins++;
  }
  return {
    goals,
    against,
    clean,
    wins,
    rate: (goals / games.length).toFixed(2),
    winRate: Math.round((100 * wins) / games.length),
  };
}

export function percentage(made, attempts) {
  if (
    !/^\d+$/.test(made) ||
    !/^\d+$/.test(attempts) ||
    Number(attempts) === 0 ||
    Number(made) > Number(attempts)
  )
    return null;
  return Math.round((100 * Number(made)) / Number(attempts));
}
