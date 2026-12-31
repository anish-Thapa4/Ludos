import {
  competitionNames,
  domestic,
  leagues,
  mls,
} from "../data/competitions.mjs";
import { matchesSearch } from "./football.js";

// Stable ESPN IDs, with one representative from each country in the first six.
export const popularClubs = [
  "359",
  "132",
  "86",
  "364",
  "103",
  "160",
  "382",
  "83",
  "124",
  "360",
  "110",
  "1068",
];
export const europeOnly = "European competitions only";
/**
 * Returns the display label describing which domestic league covers a club, or a European-only fallback.
 * @param {object} team
 * @returns {string}
 */
export function coverage(team) {
  return team.leagueIndex === mls || domestic.includes(team.leagueIndex)
    ? competitionNames[team.leagueIndex]
    : europeOnly;
}

/**
 * Indexes all league table entries by ESPN club ID, annotating each copy with its `leagueIndex`.
 * @param {Array<object>} data
 * @returns {Record<string, Array<object>>}
 */
export function clubIndex(data) {
  return Object.groupBy(
    leagues.flatMap((leagueIndex) =>
      data[leagueIndex].table.map((team) => ({ ...team, leagueIndex })),
    ),
    (team) => team.id,
  );
}

/**
 * Filters indexed clubs against a normalized search query and sorts matches alphabetically.
 * @param {Record<string, Array<object>>} clubs
 * @param {string} query
 * @returns {Array<object>}
 */
export function matchingClubs(clubs, query) {
  return Object.values(clubs)
    .map(([team]) => team)
    .filter((team) => matchesSearch(team, query))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Groups matching clubs into ordered sections, optionally surfacing featured popular clubs first.
 * @param {Record<string, Array<object>>} clubs
 * @param {string} query
 * @param {string} order Pass `"league"` to omit the featured section.
 * @returns {Array<[string, Array<object>]>}
 */
export function clubGroups(clubs, query, order) {
  const teams = matchingClubs(clubs, query);
  const featured =
    order === "league"
      ? []
      : popularClubs
          .map((id) => teams.find((team) => team.id === id))
          .filter(Boolean);
  const groups = Object.groupBy(
    teams.filter((team) => !featured.includes(team)),
    coverage,
  );
  const sections = [
    ...[...domestic, mls].map((i) => competitionNames[i]),
    europeOnly,
  ]
    .filter((label) => groups[label])
    .map((label) => [label, groups[label]]);
  if (featured.length) sections.unshift(["Popular clubs", featured]);
  return sections;
}
