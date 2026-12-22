import test from "node:test";
import assert from "node:assert/strict";
import { calendar, calendarPath } from "../src/utils/calendar.mjs";
import { scheduleFor } from "../src/utils/matchday.mjs";
import fs from "node:fs";
const base = "https://example.org/Ludos/";
const teams = [
  { id: "359", name: "Arsenal" },
  { id: "132", name: "München, FC; \\ Süd\n" + "⚽".repeat(35) },
];
const game = {
  competitionIndex: 0,
  competition: "Premier League",
  round: "leg-1",
  teams,
  date: "2027-03-14T01:30:00-05:00",
  venue: "London, UK",
};
const build = (games) => calendar(games, teams, 2026, base, Date.UTC(2026, 9));
test("calendar escapes text, folds bytes, uses UTC across DST and includes a reminder", () => {
  const { text } = build([game]);
  assert(text.endsWith("END:VCALENDAR\r\n"));
  for (const line of text.split("\r\n")) assert(Buffer.byteLength(line) <= 75);
  const body = text.replaceAll("\r\n ", "");
  for (const field of [
    "DTSTART:20270314T063000Z",
    "DTEND:20270314T083000Z",
    "LOCATION:London\\, UK",
    "SUMMARY:Arsenal vs München\\, FC\\; \\\\ Süd\\n",
    "TRIGGER:-PT15M",
    "DESCRIPTION:Premier League\\nhttps://example.org/Ludos/stats/arsenal-359/",
  ])
    assert(body.includes(field), field);
  assert(
    build([{ ...game, endDate: "2027-03-14T08:00Z" }]).text.includes(
      "DTEND:20270314T080000Z",
    ),
  );
});
test("one stable event per fixture even if both clubs are tracked or kickoff moves", () => {
  const combined = scheduleFor(
    [{ games: [game] }],
    teams.map((t) => t.id),
  );
  const uid = (g) => build([g]).text.match(/^UID:.+/m)[0];
  assert.equal(uid(game), uid({ ...game, date: "2027-04-15T15:30Z" }));
  assert.notEqual(uid(game), uid({ ...game, teams: teams.toReversed() }));
  assert.equal(build([...combined, ...combined]).count, 1);
  const result = build([
    { ...game, timeTBD: true },
    { ...game, state: "postponed", round: "leg-2" },
    { ...game, done: true },
  ]);
  assert.equal(result.skipped, 2);
  assert.equal(result.count, 0);
});
test("the build emits static, subpath-safe subscriptions", () => {
  assert.equal(calendarPath(teams[0]), "calendars/arsenal-359.ics");
  assert(
    fs
      .readFileSync("dist/" + calendarPath(teams[0]), "utf8")
      .startsWith("BEGIN:VCALENDAR\r\n"),
  );
});
test("repeat meetings have distinct UIDs and past TBD dates are ignored", () => {
  const result = build([
    game,
    { ...game, date: "2027-04-14T12:00Z" },
    { ...game, date: "2026-09-01T12:00Z", timeTBD: true },
  ]);
  assert.equal(new Set(result.text.match(/^UID:.+/gm)).size, 2);
  assert.equal(result.skipped, 0);
});
