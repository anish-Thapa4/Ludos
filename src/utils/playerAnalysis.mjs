// ESPN publishes leaders, not full squads. All totals and denominators are
// explicitly limited to the available competition rows for each athlete.
export function combinePlayers(rows) {
  const totals = new Map();
  for (const row of rows) {
    if (!totals.has(row.id))
      totals.set(row.id, { ...row, apps: 0, goals: 0, assists: 0 });
    const total = totals.get(row.id);
    for (const key of ["apps", "goals", "assists"]) total[key] += row[key];
  }
  return [...totals.values()];
}

export const involvements = (p) => p.goals + p.assists;
export const perApp = (p) => (p.apps ? involvements(p) / p.apps : null);
export const metrics = {
  Goals: (p) => p.goals,
  Assists: (p) => p.assists,
  "Goals + assists": involvements,
  "G+A per game": perApp,
};

// For a single competition preserve provider ranks. Calculated rankings
// share places for equal scores and exclude missing appearance denominators.
export function rankedPlayers(rows, mode, minimum = 0, combined = false) {
  const field = mode.toLowerCase() + "Rank";
  const measure = metrics[mode];
  const eligible = rows.filter((p) => p.apps >= minimum && measure(p) != null);
  if (!combined && ["Goals", "Assists"].includes(mode)) {
    return eligible
      .filter((p) => p[field])
      .sort((a, b) => a[field] - b[field])
      .map((p) => ({ ...p, rank: p[field] }));
  }
  eligible.sort(
    (a, b) =>
      measure(b) - measure(a) ||
      b.apps - a.apps ||
      a.name.localeCompare(b.name),
  );
  let rank = 0;
  return eligible.map((p, i) => {
    if (!i || measure(p) !== measure(eligible[i - 1])) rank = i + 1;
    return { ...p, rank };
  });
}

// Compare scoring and creation rates independently. A three-appearance
// threshold keeps one-off cameos out of both sides of the comparison.
export function similarPlayers(player, totals) {
  if (player.apps < 3) return [];
  const distance = (other) =>
    Math.hypot(
      player.goals / player.apps - other.goals / other.apps,
      player.assists / player.apps - other.assists / other.apps,
    );
  return totals
    .filter((other) => other.id !== player.id && other.apps >= 3)
    .sort((a, b) => distance(a) - distance(b) || b.apps - a.apps)
    .slice(0, 3);
}

export function clubShares(rows, teamId, metric) {
  const members = combinePlayers(rows.filter((p) => p.teamId === teamId));
  const count = metrics[metric];
  const total = members.reduce((sum, p) => sum + count(p), 0);
  return members
    .sort((a, b) => count(b) - count(a))
    .map((player) => ({
      player,
      count: count(player),
      share: total ? count(player) / total : null,
    }));
}

function shuffle(values) {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// One competition at a time. Never offer two names from the clue club or
// two identical names, even when the source contains namesakes.
export function playerQuiz(rows) {
  const questions = [];
  for (const player of shuffle(rows)) {
    const choices = [player];
    for (const option of shuffle(rows)) {
      if (
        choices.every(
          (p) => p.teamId !== option.teamId && p.name !== option.name,
        )
      )
        choices.push(option);
      if (choices.length === 4) break;
    }
    if (choices.length === 4)
      questions.push({ player, choices: shuffle(choices) });
    if (questions.length === 5) break;
  }
  return questions;
}
