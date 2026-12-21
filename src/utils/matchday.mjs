import { competitionNames, leagues } from "../data/competitions.mjs";
export const time = (competition, hour12 = false) =>
  new Date(competition).toLocaleTimeString(hour12 ? "en-US" : "en-GB", {
    hour12,
    hour: hour12 ? "numeric" : "2-digit",
    minute: "2-digit",
  });

export const localDay = (value) => new Date(value).toDateString();
export const involves = (game, id) => game.teams.some((team) => team.id === id);
export const gameKey = (game) =>
  [game.competition, game.date, ...game.teams.map((t) => t.id)].join("-");
export function kickoff(game, hour12) {
  return game.status || (game.timeTBD ? "TBD" : time(game.date, hour12));
}

export function countdown(game, now) {
  if (game.status || game.timeTBD || game.done) return "";
  const minutes = Math.ceil((Date.parse(game.date) - now) / 60000);
  if (minutes <= 0) return "Awaiting result";
  // Local calendar days stay consistent across daylight savings changes.
  const days = Math.round(
    (Date.parse(localDay(game.date)) - Date.parse(localDay(now))) / 86400000,
  );
  if (days > 1) return "In " + days + " days";
  if (days === 1) return "Tomorrow";
  return minutes < 60
    ? "In " + minutes + " min"
    : "In " + Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
}

// Scan each competition once even when both sides are followed.
export function scheduleFor(data, ids) {
  const unique = new Map();
  const filter = ids && new Set(ids);
  data.forEach(({ games }, i) => {
    if (!filter && !leagues.includes(i)) return;
    for (const game of games) {
      if (filter && !game.teams.some((t) => filter.has(t.id))) continue;
      const entry = {
        ...game,
        competition: competitionNames[i],
        competitionIndex: i,
      };
      unique.set(gameKey(entry), entry);
    }
  });
  return [...unique.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function nextGame(games, now) {
  const upcoming = games.filter((g) => !g.done && Date.parse(g.date) > now);
  return upcoming.find((g) => !g.status) ?? upcoming[0];
}

export function nextMatchday(games, now) {
  const today = localDay(now);
  const first =
    games.find((g) => localDay(g.date) === today && !g.status) ??
    nextGame(games, now);
  return first
    ? games.filter((g) => localDay(g.date) === localDay(first.date))
    : [];
}
