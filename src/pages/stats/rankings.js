// Search across a club’s competitions, then rank each club only once.
import { domesticLeague } from "./domesticLeague.js";
import trophyRecords from "../../data/records.json";
import { competitionNames, matchesSearch } from "../../utils/football.js";

export const records = Object.fromEntries(
  trophyRecords.map((record) => [record.espnId, record]),
);
// Preserve the two earlier saved sort values. A new browser starts with all four categories.
export const metrics = [
  { id: 2, name: "All trophies", field: "total" },
  { id: 0, name: "League titles", field: "leagueTitles" },
  { id: 3, name: "Domestic cups", field: "domesticCups" },
  { id: 1, name: "Champions League", field: "championsLeague" },
  { id: 4, name: "Europa League", field: "europaLeague" },
];
const competitionAliases = {
  0: "epl pl england",
  1: "germany",
  2: "spain",
  3: "italy",
  15: "france",
  4: "ucl",
  16: "uel",
  17: "uecl",
};
/**
 * Checks whether any of a club's competition entries match a multi-word club or league alias query.
 * @param entries
 * @param query
 */
function matchesQuery(entries, query) {
  const term = query.trim().toLowerCase();
  const [team] = entries;
  const league = domesticLeague(team).toLowerCase();
  if (matchesSearch(team, term) || league === term) return true;
  if (
    entries.some(
      ({ leagueIndex }) => competitionNames[leagueIndex].toLowerCase() === term,
    )
  )
    return true;
  return term
    .split(/\s+/)
    .every(
      (word) =>
        matchesSearch(team, word) ||
        (word.length >= 3 && league.includes(word)) ||
        entries.some(
          ({ leagueIndex: i }) =>
            ((word.length >= 3 || term.includes(" ")) &&
              competitionNames[i].toLowerCase().includes(word)) ||
            competitionAliases[i]?.split(" ").includes(word),
        ),
    );
}
const trophyFields = metrics
  .filter((metric) => metric.field !== "total")
  .map((metric) => metric.field);
/**
 * Returns a club's win count for one trophy field, or sums the four tracked categories for `"total"`.
 * @param record
 * @param field
 */
export function trophyCount(record, field) {
  if (!record) return null;
  if (field !== "total") return record[field] ?? null;
  return trophyFields.reduce((sum, key) => sum + (record[key] ?? 0), 0);
}

/**
 * Filters, scores, and sorts unique clubs by trophy count, placing unknown totals last in both directions.
 * @param clubs
 * @param trackedIds
 * @param options
 */
export function rankClubs(
  clubs,
  trackedIds,
  { league, savedOnly, query, metric, minimum, descending },
) {
  return Object.values(clubs)
    .filter(
      (entries) =>
        league === "all" || entries.some((team) => team.leagueIndex === league),
    )
    .filter((entries) => !savedOnly || trackedIds.includes(entries[0].id))
    .filter((entries) => matchesQuery(entries, query))
    .map(([team]) => ({
      team,
      wins: trophyCount(records[team.id], metric.field),
    }))
    .filter(({ wins }) => !minimum || wins >= minimum)
    .sort((a, b) => {
      if ((a.wins == null) !== (b.wins == null)) return a.wins == null ? 1 : -1;
      return (
        (descending ? b.wins - a.wins : a.wins - b.wins) ||
        a.team.name.localeCompare(b.team.name)
      );
    });
}
