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
function validFixture(item) {
  if (
    !record(item) ||
    !codes.includes(item.code) ||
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
    [p.pickHome, p.pickAway].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 20,
    )
  );
}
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
// Preserve pre-versioned records and unknown view
// keys. Only invalid fields are discarded, so damaged caches cannot lose clubs.
export function migrate(value) {
  const state = record(value) ? { ...value } : {};
  const learnIds = [
    "match",
    "positions",
    "play",
    "restarts",
    "table",
    "finishes",
    "europe",
  ];
  const learn = record(state.learn) ? state.learn : {};
  state.learn = {
    done: Array.isArray(learn.done)
      ? [...new Set(learn.done.filter((id) => learnIds.includes(id)))]
      : [],
    size: [14, 16, 18, 20, 22, 24, 26, 28].includes(learn.size)
      ? learn.size
      : 16,
  };
  if (!state.learn.done.length && state.learn.size === 16) delete state.learn;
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
  const p = record(state.preferences) ? { ...state.preferences } : {};
  if (p.visibleRows == null && p.pageSize != null) p.visibleRows = p.pageSize;
  if (p.startPage == null && p.home === Page.myClubs)
    p.startPage = Page.myClubs;
  if (p.startPage === "last") p.startPage = Page.home;
  delete p.pageSize;
  delete p.home;
  for (const key of [
    "still",
    "dense",
    "autoRefresh",
    "showZones",
    "showForm",
    "collapse",
    "fixturesFirst",
  ])
    if (typeof p[key] !== "boolean") delete p[key];
  delete p.name;
  if (![true, false, "auto"].includes(p.hour12)) delete p.hour12;
  if (![1, 3, 5, 7].includes(p.matchdays)) delete p.matchdays;
  if (![5, 15, 30, 60].includes(p.minutes)) delete p.minutes;
  if (![0, 5, 10, 15].includes(p.visibleRows)) delete p.visibleRows;
  if (
    p.startPage !== "recent" &&
    !(Number.isInteger(p.startPage) && pages[p.startPage])
  )
    delete p.startPage;
  if (!["popular", "league"].includes(p.clubSearchOrder))
    delete p.clubSearchOrder;
  if (p.startLeague !== "last" && !leagues.includes(p.startLeague))
    delete p.startLeague;
  if (!["en", "es", "fr", "de", "pt"].includes(p.language)) delete p.language;
  state.preferences = p;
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
  if (![0, 1, 2, "0", "1", "2"].includes(state.theme)) delete state.theme;
  if (typeof state.onboarded !== "boolean") delete state.onboarded;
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
  for (const name of ["design", "headingFont", "bodyFont", "accent"])
    if (typeof p[name] !== "string") delete p[name];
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
  state.schemaVersion = schemaVersion;
  return state;
}
