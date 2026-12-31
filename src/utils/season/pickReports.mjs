import { leagueRankings, leagueResults } from "./leagueInsights.mjs";
import { pickSummary } from "./pickInsights.mjs";

// Use local kickoff months, just like the planner. Newest first in each group.
export function groupPicks(history, by) {
  const groups = new Map();
  function add(key, name, p) {
    if (!groups.has(key)) groups.set(key, { key, name, picks: [] });
    groups.get(key).picks.push(p);
  }
  for (const p of history) {
    if (p.points == null) continue;
    if (by === "Clubs") {
      for (const t of p.game.teams) add(t.id, t.name, p);
    } else if (by === "Month") {
      const d = new Date(p.date);
      const key = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      add(key, key, p);
    } else if (by === "Confidence") {
      add(
        p.confidence ?? 0,
        ["Unrated", "Low", "Medium", "High"][p.confidence ?? 0],
        p,
      );
    } else add(p.code, p.competition, p);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      ...pickSummary(group.picks),
      exact: group.picks.filter((p) => p.points === 3).length,
    }))
    .sort((a, b) =>
      by === "Month" || by === "Confidence"
        ? b.key - a.key
        : b.accuracy - a.accuracy ||
          b.picks.length - a.picks.length ||
          a.name.localeCompare(b.name),
    );
}

export function milestones(history) {
  const settled = history.filter((p) => p.points != null);
  let exact = 0,
    run = 0,
    longest = 0;
  const competitions = new Set();
  for (const p of settled) {
    if (p.points) competitions.add(p.code);
    if (p.points === 3) {
      exact++;
      longest = Math.max(longest, ++run);
    } else run = 0;
  }
  return [
    ["Exact scores", exact, 5],
    ["Exact scores in a row", longest, 2],
    ["Correct outcomes in a row", pickSummary(settled).best, 5],
    ["Competitions with a correct outcome", competitions.size, 3],
  ];
}

// Compare picks and results over the same sample, including the frequency of draws.
export function predictionBias(history) {
  const predicted = [0, 0, 0, 0],
    actual = [0, 0, 0, 0];
  function count(values, home, away) {
    values[1 + Math.sign(away - home)]++;
    values[3] += home + away;
  }
  for (const p of history) {
    if (p.points == null) continue;
    count(predicted, p.pickHome, p.pickAway);
    count(actual, ...p.game.teams.map((team) => Number(team.score)));
  }
  return ["Home wins", "Draws", "Away wins", "Goals"].map((label, i) => ({
    label,
    predicted: predicted[i],
    actual: actual[i],
    difference: predicted[i] - actual[i],
  }));
}

// Rerank only picked, settled domestic league games. No estimates for gaps.
export function pickedStandings(feed, history) {
  const picks = new Map(
    history.filter((p) => p.points != null).map((p) => [p.game, p]),
  );
  const results = leagueResults(feed).results.filter(({ game }) =>
    picks.has(game),
  );
  const expected = results.map(({ game, day }) => {
    const p = picks.get(game);
    const teams = game.teams.map((team, i) => ({
      ...team,
      score: i ? p.pickAway : p.pickHome,
      pens: null,
    }));
    return { day, game: { ...game, teams } };
  });
  const actual = leagueRankings(feed.table, results);
  return leagueRankings(feed.table, expected).map((row, i) => ({
    team: row.team,
    played: row.matches.length,
    predicted: row.points,
    actual: actual.find((x) => x.team.id === row.team.id).points,
    rank: i + 1,
    actualRank: actual.findIndex((x) => x.team.id === row.team.id) + 1,
  }));
}
