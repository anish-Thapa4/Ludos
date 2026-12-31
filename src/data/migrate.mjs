import { nationalTeams } from "./nationalTeams.mjs";
// Validate each part of a saved record independently. Preserve unrecognised
// keys so an older build can still open a save from a newer one.
import { validLearn } from "./learnProgress.mjs";
import { codes, leagues } from "./competitions.mjs";
import { Page, pages } from "./routes.mjs";
export const schemaVersion = 1;
const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const team = (t) =>
  record(t) &&
  typeof t.id === "string" &&
  typeof t.name === "string" &&
  !!t.name &&
  [t.score, t.pens, t.logo, t.zone, t.group].every(primitive);
const primitive = (v) =>
  v == null || typeof v === "string" || typeof v === "number";
/**
 * Validates and cleans a persisted fixture reference, ensuring its ID matches code, season, and teams.
 * @param item
 */
function validFixture(item) {
  if (
    !record(item) ||
    (!codes.includes(item.code) &&
      !["nations-2027", "euro-2028", "world-2026", "qualifiers-2026"].includes(
        item.code,
      )) ||
    !Number.isInteger(item.season) ||
    ![item.homeId, item.awayId, item.home, item.away, item.date, item.id].every(
      (v) => typeof v === "string" && v.length,
    ) ||
    !Number.isFinite(Date.parse(item.date))
  )
    return false;
  const prefix = [
    item.code,
    item.season,
    item.homeId + "-" + item.awayId,
    "",
  ].join(":");
  return (
    item.id.startsWith(prefix) &&
    /^(0|[1-9]\d*)$/.test(item.id.slice(prefix.length))
  );
}
function validPrediction(p) {
  return (
    validFixture(p) &&
    codes.includes(p.code) &&
    [p.pickHome, p.pickAway].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 20,
    )
  );
}
/**
 * Validates a saved competition feed snapshot and, for leagues, requires a complete standings table.
 * @param feed
 * @param id Competition index.
 */
function validFeed(feed, id) {
  return (
    record(feed) &&
    Number.isInteger(feed.year) &&
    Number.isFinite(feed.updated) &&
    Math.abs(feed.updated) < 8.64e15 &&
    Array.isArray(feed.games) &&
    feed.games.every(
      (g) =>
        record(g) &&
        primitive(g.eventId) &&
        typeof g.date === "string" &&
        Number.isFinite(Date.parse(g.date)) &&
        typeof g.round === "string" &&
        Array.isArray(g.teams) &&
        g.teams.length === 2 &&
        g.teams.every(team) &&
        [g.note, g.detail, g.state].every(primitive) &&
        (!g.status || typeof g.status === "string"),
    ) &&
    ((!leagues.includes(id) && feed.table == null) ||
      (Array.isArray(feed.table) &&
        feed.table.length > 0 &&
        feed.table.every(
          (t) =>
            team(t) &&
            Array.isArray(t.stats) &&
            t.stats.length >= 9 &&
            t.stats.every(primitive) &&
            Array.isArray(t.form) &&
            t.form.every((x) => typeof x === "string"),
        )))
  );
}

function migrateLearn(state) {
  state.learn = validLearn(state.learn);
  if (!state.learn.done.length && state.learn.size === 16) delete state.learn;
}

function migrateFavourites(state) {
  const players = state.trackedPlayers;
  if (
    !Array.isArray(players) ||
    !players.every(
      (p) =>
        record(p) &&
        [p.id, p.name, p.teamId, p.team].every(
          (v) => typeof v === "string" && v.trim(),
        ) &&
        /^\d+$/.test(p.id),
    )
  )
    delete state.trackedPlayers;
  else state.trackedPlayers = players.slice(0, 20);
  const stars = state.starredFixtures;
  if (!Array.isArray(stars) || !stars.every(validFixture))
    delete state.starredFixtures;
  else if (stars.length > 50)
    state.starredFixtures = stars
      .slice()
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 50);
  if (
    !Array.isArray(state.predictions) ||
    !state.predictions.every(validPrediction)
  )
    delete state.predictions;
  else
    state.predictions = state.predictions.map((p) => {
      if (!("confidence" in p) || [1, 2, 3].includes(p.confidence)) return p;
      const clean = { ...p };
      delete clean.confidence;
      return clean;
    });
  if ("trackedNations" in state)
    state.trackedNations = nationCodes(state.trackedNations);
  state.trackedClubs = Array.isArray(state.trackedClubs)
    ? [
        ...new Set(
          state.trackedClubs
            .filter((id) => typeof id === "string" || Number.isInteger(id))
            .map(String),
        ),
      ]
    : [];
  if (
    typeof state.primaryClub === "string" ||
    Number.isInteger(state.primaryClub)
  )
    state.primaryClub = String(state.primaryClub);
  else delete state.primaryClub;
}

/**
 * Sanitizes saved preferences, remapping legacy keys (`pageSize`, `home`, `"last"`) to current names.
 * @param value
 */
function migratePreferences(value) {
  const preferences = record(value) ? { ...value } : {};
  if (preferences.visibleRows == null && preferences.pageSize != null)
    preferences.visibleRows = preferences.pageSize;
  if (preferences.startPage == null && preferences.home === Page.myClubs)
    preferences.startPage = Page.myClubs;
  if (preferences.startPage === "last") preferences.startPage = Page.home;
  delete preferences.pageSize;
  delete preferences.home;
  for (const key of [
    "still",
    "dense",
    "contrast",
    "autoRefresh",
    "headlines",
    "showZones",
    "showForm",
    "collapse",
    "fixturesFirst",
  ])
    if (typeof preferences[key] !== "boolean") delete preferences[key];
  delete preferences.name;
  if (![true, false, "auto"].includes(preferences.hour12))
    delete preferences.hour12;
  if (![1, 3, 5, 7].includes(preferences.matchdays))
    delete preferences.matchdays;
  if (![5, 15, 30, 60].includes(preferences.minutes))
    delete preferences.minutes;
  if (![0, 5, 10, 15].includes(preferences.visibleRows))
    delete preferences.visibleRows;
  if (
    preferences.startPage !== "recent" &&
    !(Number.isInteger(preferences.startPage) && pages[preferences.startPage])
  )
    delete preferences.startPage;
  if (!["popular", "league"].includes(preferences.clubSearchOrder))
    delete preferences.clubSearchOrder;
  if (
    preferences.startLeague !== "last" &&
    !leagues.includes(preferences.startLeague)
  )
    delete preferences.startLeague;
  if (!["en", "es", "fr", "de", "pt"].includes(preferences.language))
    delete preferences.language;
  for (const name of ["design", "headingFont", "bodyFont", "accent"])
    if (typeof preferences[name] !== "string") delete preferences[name];

  return preferences;
}

function migrateActivity(state) {
  const analytics = record(state.analytics) ? state.analytics : {};
  state.analytics = {
    ...(Number.isFinite(analytics.firstVisit)
      ? { firstVisit: analytics.firstVisit }
      : {}),
    ...(analytics.returnCounted === true ? { returnCounted: true } : {}),
    ...(analytics.starCounted === true ? { starCounted: true } : {}),
  };
  if (!Object.keys(state.analytics).length) delete state.analytics;

  const reminders = record(state.reminders) ? state.reminders : {};
  state.reminders = Object.fromEntries(
    Object.entries(reminders).filter(
      ([, r]) =>
        record(r) && typeof r.title === "string" && Number.isFinite(r.at),
    ),
  );
  if (record(state.clubPositions))
    state.clubPositions = Object.fromEntries(
      Object.entries(state.clubPositions).filter(
        ([, p]) =>
          record(p) &&
          Number.isFinite(p.updated) &&
          Number.isFinite(p.rank) &&
          Number.isFinite(p.points),
      ),
    );
  else delete state.clubPositions;
}

/**
 * Drops invalid feed snapshots and directories while allowing directory previews without games.
 * @param state
 */
function validateCaches(state) {
  for (const key of Object.keys(state)) {
    if (
      /^snapshot\d+$/.test(key) &&
      (!validFeed(state[key], Number(key.slice(8))) || !state[key].games.length)
    )
      delete state[key];
  }
  const entries = state.directory?.entries;
  if (
    !Array.isArray(entries) ||
    entries.length !== codes.length ||
    !entries.every(
      (entry, i) =>
        validFeed(entry, i) &&
        Array.isArray(entry.members) &&
        /^current\/[\w.-]+\.json$/.test(entry.file),
    )
  )
    delete state.directory;
}

/**
 * Validates and normalizes every section of a saved localStorage record independently.
 * Preserves unrecognized keys so older builds can safely open saves from newer ones.
 * @param value
 */
export function migrate(value) {
  const state = record(value) ? { ...value } : {};
  migrateLearn(state);
  migrateFavourites(state);
  state.preferences = migratePreferences(state.preferences);
  if (![0, 1, 2, "0", "1", "2"].includes(state.theme)) delete state.theme;
  if (typeof state.onboarded !== "boolean") delete state.onboarded;
  migrateActivity(state);
  validateCaches(state);
  state.schemaVersion = schemaVersion;
  return state;
}

export function nationCodes(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter((code) => nationalTeams.has(code)))]
    : [];
}
