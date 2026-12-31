import { clubPath } from "../data/routes.mjs";
import { codes } from "../data/competitions.mjs";
export const calendarPath = (team) =>
  "calendars/" + clubPath(team).split("/")[1] + ".ics";
const utc = (ms) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z");
const escape = (s) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
const encoder = new TextEncoder();
/**
 * Folds an iCalendar line at 75 UTF-8 octets (including the leading space on continuation lines) without splitting multi-byte characters.
 * @param {string} line
 * @returns {string}
 */
function fold(line) {
  if (encoder.encode(line).length <= 75) return line;
  let out = "",
    size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    size += bytes;
    out += char;
  }
  return out;
}
/**
 * Serializes upcoming confirmed fixtures for the selected clubs into an RFC 5545 `.ics` calendar string.
 * Uses the season start date in each UID so rescheduled matches update the same event rather than duplicating.
 * @param {Array<object>} games
 * @param {Array<object> | null} clubs Use null for an already selected watchlist.
 * @param {number} year
 * @param {string} base
 * @param {number} [now]
 * @returns {{ text: string, count: number, skipped: number }}
 */
export function calendar(games, clubs, year, base, now = Date.now()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ludos//Football fixtures//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Ludos - " +
      escape(
        !clubs ? "Watchlist" : clubs.length === 1 ? clubs[0].name : "My Clubs",
      ),
  ];
  const seen = new Set();
  const occurrences = new Map();
  let skipped = 0;
  for (const g of games) {
    const team = clubs?.find((c) => g.teams.some((t) => t.id === c.id));
    if (clubs && !team) continue;
    // The season start date stays fixed when a match moves across days.
    const key =
      [
        g.national?.edition ?? codes[g.competitionIndex],
        year + "0701",
        g.round,
        ...g.teams.map((t) => t.id),
      ].join("-") +
      "@" +
      new URL(base).hostname;
    const dates = occurrences.get(key) ?? new Set();
    if (dates.has(g.date)) continue;
    const occurrence = dates.size;
    dates.add(g.date);
    occurrences.set(key, dates);
    const uid = occurrence ? occurrence + "-" + key : key;
    const start = Date.parse(g.date);
    if (
      !(start > now) ||
      g.done ||
      ["cancelled", "final", "live"].includes(g.state)
    )
      continue;
    if (g.timeTBD || g.status || ["postponed", "suspended"].includes(g.state)) {
      skipped++;
      continue;
    }

    seen.add(uid);
    const end = Date.parse(g.endDate);
    const summary = escape(g.teams.map((t) => t.name).join(" vs "));
    const url = new URL(
      g.national ? "international/" : team ? clubPath(team) : "planner/",
      base,
    );
    if (g.national) {
      url.searchParams.set("edition", g.national.edition);
      url.searchParams.set("game", g.eventId);
    } else if (!team && g.eventId)
      url.searchParams.set(
        "match",
        codes[g.competitionIndex] + ":" + g.eventId,
      );
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + escape(uid),
      "DTSTAMP:" + utc(now),
      "DTSTART:" + utc(start),
      "DTEND:" + utc(end > start ? end : start + 7200000),
      "SUMMARY:" + summary,
      "DESCRIPTION:" + escape(g.competition + "\n" + url),
      "URL:" + url.href,
    );
    if (g.venue) lines.push("LOCATION:" + escape(g.venue));
    lines.push(
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + summary,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR", "");
  return { text: lines.map(fold).join("\r\n"), count: seen.size, skipped };
}
