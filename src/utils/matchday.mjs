// Match labels and schedule selection share one definition of an active fixture.
import {
  beforeKickoff,
  scheduledWindow,
  liveWindow,
  pollInterval,
} from "../data/refreshPolicy.mjs";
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
export const inWindow = (game, now) => {
  const elapsed = now - Date.parse(game.date);
  if (game.done || elapsed < -beforeKickoff) return false;
  if (game.state === "live" || game.state === "suspended")
    return elapsed <= liveWindow;
  return !game.timeTBD && !game.status && elapsed <= scheduledWindow;
};
export const pending = (g, now = Date.now()) =>
  !g.done &&
  (g.state === "live" ||
    Date.parse(g.date) > now ||
    inWindow(g, now) ||
    localDay(g.date) === localDay(now));
export const scored = (g) =>
  g.done ||
  g.state === "live" ||
  (g.state === "suspended" && g.teams.every((t) => t.score != null));
export const score = (g, teams = g.teams) =>
  teams.map((t) => t.score ?? "–").join(" – ");
export const updating = (game, now = Date.now()) =>
  !scored(game) &&
  !game.status &&
  !game.timeTBD &&
  Date.parse(game.date) <= now;
export function matchLabel(game, hour12, now = Date.now()) {
  if (game.state === "live")
    return ["LIVE", game.detail].filter(Boolean).join(" · ");
  if (game.done)
    return [
      "FT",
      game.detail || (game.teams.some((t) => t.pens != null) ? "pens" : ""),
    ]
      .filter(Boolean)
      .join(" · ");
  const label = kickoff(game, hour12);
  return updating(game, now) ? label + " · Score updating…" : label;
}
export function kickoff(game, hour12) {
  return game.status || (game.timeTBD ? "TBD" : time(game.date, hour12));
}

export function countdown(game, now) {
  if (game.status || game.timeTBD || scored(game)) return "";
  const minutes = Math.ceil((Date.parse(game.date) - now) / 60000);
  if (minutes <= 0) return "Score updating…";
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
  const upcoming = games.filter((g) => pending(g, now));
  return (
    upcoming.find((g) => g.state === "live") ??
    upcoming.find((g) => !g.status) ??
    upcoming[0]
  );
}

export function nextMatchday(games, now) {
  const today = localDay(now);
  const first =
    games.find((g) => localDay(g.date) === today) ?? nextGame(games, now);
  return first
    ? games.filter((g) => localDay(g.date) === localDay(first.date))
    : [];
}

export function activeFeeds(data, tracked, now) {
  return data.flatMap(({ games }, id) =>
    games.some(
      (g) =>
        inWindow(g, now) &&
        (localDay(g.date) === localDay(now) ||
          g.state === "live" ||
          g.state === "suspended" ||
          g.teams.some((t) => tracked.includes(t.id))),
    )
      ? [id]
      : [],
  );
}
export function freshness(data, active, now, ids) {
  const relevant = active.filter((i) => ids.includes(i));
  const updated = Math.min(
    ...(relevant.length ? relevant : ids).map((i) => data[i].updated),
  );
  return {
    updated,
    stale: relevant.length > 0 && now - updated > pollInterval,
  };
}
