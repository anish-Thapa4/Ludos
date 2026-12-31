import { gameKey } from "../../utils/matchday.mjs";
import { endsAt } from "./schedule.mjs";

export const confirmed = (g, now) =>
  !g.done &&
  g.state === "scheduled" &&
  !g.timeTBD &&
  !g.status &&
  Date.parse(g.date) > now;

// Earliest finish maximises the number of complete games. Optionally reserve
// one fixture first, then solve the independent windows on either side.
export function itinerary(games, now, anchor, minutes) {
  const options = games.filter((g) => confirmed(g, now));
  const must = options.find((g) => gameKey(g) === anchor);
  const gap = minutes * 60000;
  const fits = (a, b) => endsAt(a) + gap <= Date.parse(b.date);
  const selected = [];
  for (const game of options.sort((a, b) => endsAt(a) - endsAt(b))) {
    if (must && must !== game && !fits(must, game) && !fits(game, must))
      continue;
    if (!selected.length || fits(selected.at(-1), game)) selected.push(game);
  }
  return selected;
}

export function recap(games) {
  const totals = {
    games: 0,
    goals: 0,
    home: 0,
    draw: 0,
    away: 0,
    high: [],
    max: -1,
  };
  for (const game of games) {
    if (!game.done || !game.teams.every((t) => /^\d+$/.test(t.score))) continue;
    const [a, b] = game.teams.map((t) => Number(t.score));
    totals.games++;
    totals.goals += a + b;
    totals[a === b ? "draw" : a > b ? "home" : "away"]++;
    if (a + b > totals.max) {
      totals.high = [];
      totals.max = a + b;
    }
    if (a + b === totals.max) totals.high.push(game);
  }
  return totals;
}

// Compare known kickoffs, never infer travel, injuries or recovery time.
export function turnarounds(schedule, fixtures) {
  const last = new Map(),
    selected = new Set(fixtures);
  const result = [];
  for (const g of schedule) {
    if (
      g.status ||
      g.timeTBD ||
      !["scheduled", "live", "final"].includes(g.state)
    )
      continue;
    for (const team of g.teams) {
      const previous = last.get(team.id);
      const hours = (Date.parse(g.date) - Date.parse(previous?.date)) / 3600000;
      if (selected.has(g) && hours > 0 && hours <= 72)
        result.push({ team, game: g, previous, hours });
      last.set(team.id, g);
    }
  }
  return result.sort((a, b) => a.hours - b.hours);
}
