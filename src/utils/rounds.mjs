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
  if (code === "usa.1") {
    if (slug === "mls-cup") return "Final";
    if (slug.endsWith("wild-card")) return "Wild card";
    if (slug.endsWith("round-one")) return "Round one";
    if (slug.endsWith("semifinals")) return "Conference semi-finals";
    if (slug.endsWith("final")) return "Conference finals";
  }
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
    (game) =>
      !["league-phase", "group-stage", "regular-season"].includes(game.round),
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

// The return fixture reverses home and away. Pair within a single round only.
export function twoLegTies(games) {
  const pairs = Object.groupBy(games, (game) =>
    game.teams
      .map((team) => team.id)
      .sort()
      .join(":"),
  );
  return Object.values(pairs).flatMap((pair) => {
    pair.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
    if (pair.length === 1 && /^(2nd|second) leg/i.test(pair[0].note))
      return [[null, pair[0]]];
    // Chunk rather than truncate: a third meeting in one round (a
    // replay or a rescheduled leg) still gets its own card instead
    // of silently disappearing from the bracket.
    const ties = [];
    for (let i = 0; i < pair.length; i += 2)
      ties.push([pair[i], pair[i + 1] ?? null]);
    return ties;
  });
}
