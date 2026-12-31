import { nationalTeams } from "../data/nationalTeams.mjs";
// Portable data has an explicit schema separate from the forward-compatible
// browser record. Never import caches, analytics, install or navigation state.
import { migrate } from "../data/migrate.mjs";
import { codes } from "../data/competitions.mjs";
import { validLearn } from "../data/learnProgress.mjs";
import { storyLibrary } from "./feedLibrary.mjs";
import { cleanOutcomes, cleanScenarios } from "./season/scenarioStorage.mjs";
import { layout, favourites, defaultLayout } from "../pages/home/dashboard.mjs";

const blank = {
  settings: {
    preferences: {},
    theme: 0,
    dashboard: defaultLayout,
    "view.hidePlannerScores": false,
  },
  following: {
    trackedClubs: [],
    trackedNations: [],
    primaryClub: null,
    trackedPlayers: [],
    favouriteCompetitions: [],
  },
  fixtures: { starredFixtures: [], reminders: {} },
  predictions: { predictions: [] },
  simulations: {},
  news: { feedLibrary: { read: [], saved: [] } },
  learning: { learn: validLearn() },
};
export const sections = {
  settings: "Settings and layout",
  following: "Clubs, national teams, players and competitions",
  fixtures: "Stars and reminders",
  predictions: "Season predictions",
  simulations: "Simulations",
  news: "Club Feed",
  learning: "Learn",
};
export const maxBytes = 4 * 1024 * 1024;
const object = (value) =>
  value && typeof value === "object" && !Array.isArray(value);
const simulation = (key) =>
  /^(sim|scenarios)\.\d{4}\./.test(key) &&
  codes.includes(key.split(".").slice(2).join("."));
const fields = (record, keys) =>
  Object.fromEntries(
    keys.filter((k) => Object.hasOwn(record, k)).map((k) => [k, record[k]]),
  );
const fixture = [
  "id",
  "code",
  "season",
  "date",
  "homeId",
  "awayId",
  "home",
  "away",
];
const preferences = [
  "design",
  "accent",
  "hour12",
  "language",
  "dense",
  "still",
  "startLeague",
  "clubSearchOrder",
  "minutes",
  "matchdays",
  "fixturesFirst",
  "autoRefresh",
  "headlines",
  "showForm",
  "showZones",
  "collapse",
  "startPage",
  "visibleRows",
  "headingFont",
  "bodyFont",
  "contrast",
];
const isId = (v) => typeof v === "string" && /^\d{1,12}$/.test(v);
function clean(input) {
  const value = migrate(
    Object.fromEntries(
      Object.entries(input).filter(([k]) => !/^snapshot|^directory/.test(k)),
    ),
  );
  const alerts = Object.entries(value.reminders).filter(
    ([key, r]) =>
      key.length <= 500 &&
      r.title.length <= 256 &&
      Math.abs(r.at) < 8.64e15 &&
      !Object.hasOwn(Object.prototype, key),
  );
  const trackedClubs = value.trackedClubs.filter(isId);
  const refs = (items = [], prediction = false) =>
    items
      .filter(
        (r) =>
          [r.homeId, r.awayId].every(
            (id) =>
              isId(id) ||
              (!prediction &&
                [
                  "nations-2027",
                  "euro-2028",
                  "world-2026",
                  "qualifiers-2026",
                ].includes(r.code) &&
                nationalTeams.has(id)),
          ) &&
          r.home.length <= 200 &&
          r.away.length <= 200 &&
          r.season >= 1900 &&
          r.season < 3000,
      )
      .map((r) =>
        fields(
          r,
          prediction
            ? [...fixture, "pickHome", "pickAway", "confidence"]
            : fixture,
        ),
      );
  return {
    settings: {
      preferences: fields(value.preferences, preferences),
      theme: Number(value.theme ?? 0),
      dashboard: layout(value.dashboard),
      "view.hidePlannerScores": value["view.hidePlannerScores"] === true,
    },
    following: {
      trackedClubs,
      trackedNations: value.trackedNations ?? [],
      primaryClub: trackedClubs.includes(value.primaryClub)
        ? value.primaryClub
        : null,
      trackedPlayers: (value.trackedPlayers ?? [])
        .filter(
          (p) => isId(p.teamId) && p.name.length <= 200 && p.team.length <= 200,
        )
        .map((p) => fields(p, ["id", "name", "teamId", "team"])),
      favouriteCompetitions: favourites(value.favouriteCompetitions),
    },
    fixtures: {
      starredFixtures: refs(value.starredFixtures),
      reminders: Object.fromEntries(
        alerts.map(([key, r]) => [key, fields(r, ["title", "at"])]),
      ),
    },
    predictions: { predictions: refs(value.predictions, true) },
    simulations: Object.fromEntries(
      Object.entries(value)
        .filter(([key, v]) => simulation(key) && v != null)
        .map(([key, v]) => [
          key,
          key.startsWith("sim.") ? cleanOutcomes(v) : cleanScenarios(v),
        ]),
    ),
    news: { feedLibrary: storyLibrary(value.feedLibrary) },
    learning: { learn: validLearn(value.learn) },
  };
}

export function backup(record, selected) {
  const groups = fields(clean(record), selected);
  return JSON.stringify({
    format: "ludos-1",
    created: new Date().toISOString(),
    groups,
  });
}

// Reject malformed imports *before* offering replacement. Match values, not
// object property order. Only known fields from the clean copy are returned.
function same(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
export function parseBackup(text) {
  if (typeof text !== "string" || text.length > maxBytes) throw Error("Size");
  const file = JSON.parse(text);
  if (
    file?.format !== "ludos-1" ||
    !Number.isFinite(Date.parse(file.created)) ||
    !object(file.groups)
  )
    throw Error("Format");
  const keys = Object.keys(file.groups);
  if (
    !keys.length ||
    keys.some((key) => !Object.hasOwn(blank, key) || !object(file.groups[key]))
  )
    throw Error("Section");
  if (
    file.groups.following &&
    !Object.hasOwn(file.groups.following, "trackedNations")
  )
    file.groups.following.trackedNations = [];
  const groups = fields(
    clean(
      Object.fromEntries(Object.values(file.groups).flatMap(Object.entries)),
    ),
    keys,
  );
  if (!same(groups, file.groups)) throw Error("Invalid backup");
  for (const list of [
    groups.predictions?.predictions,
    groups.fixtures?.starredFixtures,
    groups.following?.trackedPlayers,
  ]) {
    if (list && new Set(list.map((r) => r.id)).size !== list.length)
      throw Error("Duplicate");
  }
  return { created: file.created, groups };
}

export function changesFor(record, selected, groups = blank) {
  const changes = {};
  for (const id of selected) {
    if (!Object.hasOwn(groups, id)) throw Error("Section");
    if (id === "simulations")
      for (const key of Object.keys(record))
        if (simulation(key)) changes[key] = undefined;
    if (id === "following") {
      changes.clubPositions = undefined;
      if (groups.following.trackedClubs.length) changes.onboarded = true;
    }
    Object.assign(changes, groups[id]);
  }
  return changes;
}
