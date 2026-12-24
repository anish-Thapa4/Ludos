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

export function rounds(competition) {
  const fixtures = (competition?.games ?? []).filter(
    (game) => !["league-phase", "group-stage"].includes(game.round),
  );
  return Object.groupBy(fixtures, (game) =>
    roundName(game.round, competition.code),
  );
}

// Older European group stages went straight to the last 16. Short domestic
// cups may begin at the semi-finals or consist of a single final.
export function bracketColumns(keys, isEuropean, grouped) {
  if (isEuropean)
    return grouped && !keys.includes(stages[0]) ? stages.slice(1) : stages;
  if (keys.length === 1 && keys[0] === "Final") return ["Final"];
  const startsAtSemis =
    keys.includes("Semi-finals") && !keys.includes("Quarter-finals");
  return stages.slice(startsAtSemis ? 3 : 1);
}
