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
/**
 * Reports whether a match falls inside its active polling window based on kickoff time and status.
 * @param {object} game
 * @param {number} now
 * @returns {boolean}
 */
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
/**
 * Formats the primary status or kickoff label for a match row (live clock, final result, or kickoff time).
 * @param {object} game
 * @param {boolean} hour12
 * @param {number} [now]
 * @returns {string}
 */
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

/**
 * Returns a human-readable countdown to kickoff, comparing local calendar days so DST shifts stay accurate.
 * @param {object} game
 * @param {number} now
 * @returns {string}
 */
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

/**
 * Merges and deduplicates fixtures across feeds, sorting chronologically.
 * Scans each competition once even when both teams in a fixture are followed.
 * @param {Array<object>} data
 * @param {string[]} [ids] Club IDs to filter by; when omitted, includes all league fixtures.
 * @param {boolean} [includeCups] Include domestic cups even without a club filter.
 * @returns {Array<object>}
 */
export function scheduleFor(data, ids, includeCups = false) {
  const unique = new Map();
  const filter = ids && new Set(ids);
  data.forEach(({ games }, i) => {
    if (!includeCups && !filter && !leagues.includes(i)) return;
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

/**
 * Selects the highest-priority upcoming fixture: live first, then next un-postponed match.
 * @param {Array<object>} games
 * @param {number} now
 * @returns {object | undefined}
 */
export function nextGame(games, now) {
  const upcoming = games.filter((g) => pending(g, now));
  return (
    upcoming.find((g) => g.state === "live") ??
    upcoming.find((g) => !g.status) ??
    upcoming[0]
  );
}

/**
 * Returns all fixtures falling on today's local calendar date, or on the date of the next upcoming fixture.
 * @param {Array<object>} games
 * @param {number} now
 * @returns {Array<object>}
 */
export function nextMatchday(games, now) {
  const today = localDay(now);
  const first =
    games.find((g) => localDay(g.date) === today) ?? nextGame(games, now);
  return first
    ? games.filter((g) => localDay(g.date) === localDay(first.date))
    : [];
}

/**
 * Returns feed indices that currently have an active fixture worth polling.
 * @param {Array<object>} data
 * @param {string[]} tracked
 * @param {number} now
 * @returns {number[]}
 */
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
/**
 * Computes the oldest relevant update timestamp and whether active feeds have fallen behind the poll interval.
 * @param {Array<object>} data
 * @param {number[]} active
 * @param {number} now
 * @param {number[]} ids
 * @returns {{ updated: number, stale: boolean }}
 */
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
