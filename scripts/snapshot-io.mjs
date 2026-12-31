// Validate before replacing a known-good file. Atomic rename protects each
// individual write, while update-snapshots stages cross-season changes.
import { updaterTimeout, updaterAttempts } from "../src/data/refreshPolicy.mjs";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { leagues, codes, seasonLabel } from "../src/data/competitions.mjs";

export async function requestJSON(
  url,
  {
    fetcher = fetch,
    sleep = delay,
    attempts = updaterAttempts,
    timeout = updaterTimeout,
    validate = () => {},
  } = {},
) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const value = await response.json();
      validate(value);
      return value;
    } catch (error) {
      console.warn(
        `Request attempt ${attempt}/${attempts}: ${url}: ${error.message}`,
      );
      if (attempt === attempts) throw error;
      await sleep(1000 * 2 ** (attempt - 1));
    }
  }
  throw Error("No request attempts");
}

export function atomicJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify(value));
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

export function validateSnapshot(feed, code, year, previous, archive = false) {
  const ensure = (condition, reason) => {
    if (!condition) throw Error(`${code}: ${reason}`);
  };
  const team = (t) =>
    t &&
    typeof t.id === "string" &&
    t.id.length &&
    typeof t.name === "string" &&
    t.name.trim();
  ensure(
    feed?.year === year &&
      feed.season === seasonLabel(year, codes.indexOf(code)),
    "wrong season",
  );
  ensure(
    Number.isFinite(feed.updated) && feed.updated > 0,
    "invalid timestamp",
  );
  ensure(Array.isArray(feed.games) && feed.games.length > 0, "empty fixtures");
  const ids = new Set();
  for (const game of feed.games) {
    ensure(
      typeof game.eventId === "string" &&
        game.eventId &&
        !ids.has(game.eventId),
      "missing or duplicate event ID",
    );
    ids.add(game.eventId);
    ensure(
      Number.isFinite(Date.parse(game.date)) && typeof game.round === "string",
      "invalid fixture date or round",
    );
    ensure(
      Array.isArray(game.teams) &&
        game.teams.length === 2 &&
        game.teams.every(team) &&
        game.teams[0].id !== game.teams[1].id,
      "invalid fixture teams",
    );
    ensure(
      ["scheduled", "live", "final", "postponed", "suspended"].includes(
        game.state,
      ) && game.done === (game.state === "final"),
      "invalid fixture state",
    );
    if (game.done)
      ensure(
        game.teams.every((t) => /^\d+$/.test(String(t.score))),
        "invalid final score",
      );
    if (archive) ensure(game.done, "unfinished archive");
  }
  if (leagues.includes(codes.indexOf(code))) {
    ensure(
      Array.isArray(feed.table) && feed.table.length >= 2,
      "missing standings",
    );
    ensure(
      new Set(feed.table.map((t) => t.id)).size === feed.table.length,
      "duplicate standings teams",
    );
    ensure(
      feed.table.every(
        (t) =>
          team(t) &&
          Array.isArray(t.stats) &&
          t.stats.length === 9 &&
          t.stats.every(
            (v) => v !== "" && v != null && Number.isFinite(Number(v)),
          ),
      ),
      "invalid standings statistics",
    );
    if (previous?.year === year)
      ensure(feed.table.length >= previous.table.length, "truncated standings");
  }
  if (previous?.year === year) {
    const finals = new Set(
      feed.games.filter((g) => g.done).map((g) => g.eventId),
    );
    ensure(
      previous.games.filter((g) => g.done).every((g) => finals.has(g.eventId)),
      "lost completed results",
    );
    // Reject suspicious partial calendar responses rather than publishing a cut-down season.
    ensure(
      feed.games.length >= Math.ceil(previous.games.length * 0.9),
      "truncated fixtures",
    );
  }
  return feed;
}

export function validatePlayers(players) {
  if (
    !Array.isArray(players) ||
    !players.length ||
    new Set(players.map((p) => p.id)).size !== players.length ||
    !players.every(
      (p) =>
        [p.id, p.name, p.teamId, p.team].every(
          (v) => typeof v === "string" && v.trim(),
        ) &&
        [p.apps, p.goals, p.assists].every(
          (n) => Number.isInteger(n) && n >= 0,
        ),
    )
  )
    throw Error("Invalid or empty player statistics");
  return players;
}
