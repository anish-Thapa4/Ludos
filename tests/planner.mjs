import test from "node:test";
import assert from "node:assert/strict";
import {
  calendarDays,
  dayKey,
  noon,
  shift,
  closestDay,
  readPlan,
  overlaps,
} from "../src/pages/planner/schedule.mjs";
import { gameKey, scheduleFor } from "../src/utils/matchday.mjs";
import { calendar } from "../src/utils/calendar.mjs";

const game = {
  competition: "FA Cup",
  competitionIndex: 5,
  date: "2027-01-02T23:00Z",
  eventId: "7777",
  state: "scheduled",
  teams: [
    { id: "100", name: "North" },
    { id: "200", name: "South" },
  ],
};
const now = Date.parse("2027-01-01T00:00Z");

test("planner builds complete local weeks and months over daylight saving and year boundaries", () => {
  assert.deepEqual(calendarDays("2027-01-02", false), [
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
  assert.equal(shift("2027-03-14", 1), "2027-03-15");
  assert.equal(shift("2026-11-02", -1), "2026-11-01");
  assert.equal(dayKey(noon("2028-02-29")), "2028-02-29");
  for (const day of ["2027-02-01", "2027-03-14", "2028-02-29", "2026-11-01"]) {
    const cells = calendarDays(day, true);
    assert.equal(noon(cells[0]).getDay(), 1);
    assert.equal(noon(cells.at(-1)).getDay(), 0);
    assert(cells.includes(day));
    assert([28, 35, 42].includes(cells.length));
    assert.equal(new Set(cells).size, cells.length);
  }
});

test("links accept real in-season days and known competition codes", () => {
  assert.deepEqual(readPlan("?day=2026-07-01&competition=eng.fa", 2026), {
    day: "2026-07-01",
    competition: 5,
    mine: false,
    starred: false,
  });
  for (const day of ["2027-02-29", "2023-08-31", "2028-01-01", "bad"]) {
    assert.deepEqual(
      readPlan("?day=" + day + "&competition=other&view=starred", 2026),
      { day: null, competition: -1, mine: false, starred: true },
    );
  }
  assert.deepEqual(
    readPlan("?day=2023-09-07&competition=qualifiers-2026&view=mine", 2026),
    { day: "2023-09-07", competition: -6, mine: true, starred: false },
  );
  assert.equal(
    readPlan("?day=2026-06-11&competition=world-2026", 2026).competition,
    -5,
  );
  const days = ["2027-01-02", "2027-01-09"];
  assert.equal(closestDay(days, "2027-01-03"), days[1]);
  assert.equal(closestDay(days, "2027-01-02"), days[0]);
  assert.equal(closestDay(days, "2027-06-30"), days[1]);
  assert.equal(closestDay([], "2027-01-01"), "2027-01-01");
});

test("planner includes lower-division cup ties once, even when neither side is followed", () => {
  const data = Array.from({ length: 6 }, (_, i) => ({
    games: i === 5 ? [game, game] : [],
  }));
  assert.deepEqual(scheduleFor(data), []);
  assert.deepEqual(scheduleFor(data, null, true), [game]);
});

test("watchlist flags actual overlaps across midnight, ignoring unavailable or completed matches", () => {
  const second = { ...game, date: "2027-01-03T00:15Z" };
  assert.deepEqual(
    overlaps([second, game], now),
    new Set([gameKey(game), gameKey(second)]),
  );
  assert.equal(
    overlaps([second, { ...game, endDate: second.date }], now).size,
    0,
  );
  assert.equal(
    overlaps([second, game], Date.parse("2027-01-03T03:00Z")).size,
    0,
  );
  for (const fields of [
    { timeTBD: true },
    { state: "suspended" },
    { status: "Postponed" },
    { done: true },
    { date: "2027-01-03T01:00Z" },
  ]) {
    assert.equal(overlaps([game, { ...second, ...fields }], now).size, 0);
  }
});

test("watchlist calendar includes confirmed matches, alarms and subpath-safe match links", () => {
  const { text, count, skipped } = calendar(
    [game, game, { ...game, timeTBD: true, date: "2027-02-02T11:00Z" }],
    null,
    2026,
    "https://example.org/Ludos/",
    now,
  );
  assert.equal(count, 1);
  assert.equal(skipped, 1);
  const raw = text.replaceAll("\r\n ", "");
  assert(
    raw.includes("URL:https://example.org/Ludos/planner/?match=eng.fa%3A7777"),
  );
  assert(raw.includes("DTEND:20270103T010000Z"));
  assert(raw.includes("TRIGGER:-PT15M"));
});
