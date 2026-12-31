import { gameKey } from "../../utils/matchday.mjs";
import { codes } from "../../data/competitions.mjs";

// Local dates sort lexically. Use calendar arithmetic at noon to cross DST safely.
export function dayKey(value) {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
}
export const noon = (day) => new Date(day + "T12:00:00");
export function shift(day, days) {
  const date = noon(day);
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

export function calendarDays(day, month) {
  const first = month ? day.slice(0, 8) + "01" : day;
  const offset = (noon(first).getDay() + 6) % 7;
  const last = noon(first);
  last.setMonth(last.getMonth() + 1, 0);
  const cells = month ? Math.ceil((offset + last.getDate()) / 7) * 7 : 7;
  return Array.from({ length: cells }, (_, i) => shift(first, i - offset));
}

export function readPlan(search, year) {
  const params = new URLSearchParams(search);
  const day = params.get("day");
  return {
    day:
      day &&
      /^\d{4}-\d\d-\d\d$/.test(day) &&
      dayKey(noon(day)) === day &&
      day >= "2023-09-01" &&
      day <= year + 1 + "-12-31"
        ? day
        : null,
    competition:
      params.get("competition") === "nations-2027"
        ? -3
        : params.get("competition") === "euro-2028"
          ? -4
          : params.get("competition") === "world-2026"
            ? -5
            : params.get("competition") === "qualifiers-2026"
              ? -6
              : codes.indexOf(params.get("competition")),
    mine: params.get("view") === "mine",
    starred: params.get("view") === "starred",
  };
}

export function closestDay(days, target) {
  return days.find((day) => day >= target) ?? days.at(-1) ?? target;
}

// Use the same two-hour fallback as iCalendar. Check every pair in the
// bounded watchlist so simultaneous and cross-midnight fixtures both count.
export function endsAt(game) {
  const start = Date.parse(game.date);
  const end = Date.parse(game.endDate);
  return end > start ? end : start + 7200000;
}

export function overlaps(games, now) {
  const windows = games
    .filter(
      (g) =>
        !g.done &&
        !g.timeTBD &&
        !g.status &&
        (g.state === "scheduled" || g.state === "live"),
    )
    .map((g) => {
      const start = Date.parse(g.date);

      return {
        key: gameKey(g),
        start,
        end: endsAt(g),
      };
    })
    .filter((g) => g.end > now);
  const result = new Set();
  for (const [i, a] of windows.entries()) {
    for (const b of windows.slice(i + 1)) {
      if (a.start < b.end && b.start < a.end) {
        result.add(a.key);
        result.add(b.key);
      }
    }
  }
  return result;
}
