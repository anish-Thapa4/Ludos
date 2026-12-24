// ESPN uses different names for the same knockout stage across competitions.
const stages = [
  "Knockout Round Playoffs",
  "Round of 16",
  "Quarter-finals",
  "Semi-finals",
  "Final",
];
const stageLabels = {
  "round-of-16": stages[1],
  quarterfinals: stages[2],
  semifinals: stages[3],
  final: stages[4],
  finals: stages[4],
  "fifth-round": stages[1],
};

/**
 * Normalizes ESPN round slugs into consistent knockout stage labels across competitions.
 * @param {string} slug
 * @param {string} code
 * @returns {string}
 */
function roundName(slug, code) {
  if (slug === "fourth-round" && code === "eng.league_cup") return stages[1];
  if (stageLabels[slug]) return stageLabels[slug];
  if (slug.includes("playoff")) return stages[0];
  if (/^20/.test(slug)) return "Final";
  return slug
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(" Of ", " of ");
}

/**
 * Groups non-league/group fixtures of a competition by normalized knockout stage name.
 * @param {object} competition
 * @returns {Record<string, Array<object>>}
 */
export function rounds(competition) {
  const fixtures = (competition?.games ?? []).filter(
    (game) => !["league-phase", "group-stage"].includes(game.round),
  );
  return Object.groupBy(fixtures, (game) =>
    roundName(game.round, competition.code),
  );
}

/**
 * Chooses the ordered bracket columns for a cup based on format and which rounds exist.
 * Older European group stages skip playoffs, and short domestic cups may start at semi-finals or a single final.
 * @param {string[]} keys
 * @param {boolean} isEuropean
 * @param {boolean} grouped
 * @returns {string[]}
 */
export function bracketColumns(keys, isEuropean, grouped) {
  if (isEuropean)
    return grouped && !keys.includes(stages[0]) ? stages.slice(1) : stages;
  if (keys.length === 1 && keys[0] === "Final") return ["Final"];
  const startsAtSemis =
    keys.includes("Semi-finals") && !keys.includes("Quarter-finals");
  return stages.slice(startsAtSemis ? 3 : 1);
}
