import { competitionNames, domestic, leagues } from "../data/competitions.mjs";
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
export function coverage(team) {
  return domestic.includes(team.leagueIndex)
    ? competitionNames[team.leagueIndex]
    : europeOnly;
}

export function clubIndex(data) {
  return Object.groupBy(
    leagues.flatMap((leagueIndex) =>
      data[leagueIndex].table.map((team) => ({ ...team, leagueIndex })),
    ),
    (team) => team.id,
  );
}

export function matchingClubs(clubs, query) {
  return Object.values(clubs)
    .map(([team]) => team)
    .filter((team) => matchesSearch(team, query))
    .sort((a, b) => a.name.localeCompare(b.name));
}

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
  const sections = [...domestic.map((i) => competitionNames[i]), europeOnly]
    .filter((label) => groups[label])
    .map((label) => [label, groups[label]]);
  if (featured.length) sections.unshift(["Popular clubs", featured]);
  return sections;
}
