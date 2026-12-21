const stages = [
  "Knockout Round Playoffs",
  "Round of 16",
  "Quarter-finals",
  "Semi-finals",
  "Final",
];
const round = (s) =>
  ({
    "round-of-16": stages[1],
    quarterfinals: stages[2],
    semifinals: stages[3],
    final: stages[4],
    finals: stages[4],
    "fifth-round": stages[1],
  })[s] ||
  (/playoff/.test(s)
    ? stages[0]
    : /^20/.test(s)
      ? "Final"
      : s
          .replaceAll("-", " ")
          .replace(/\b\w/g, (l) => l.toUpperCase())
          .replace(" Of ", " of "));
function rounds(competition) {
  return Object.groupBy(
    competition?.games.filter(
      (g) => !["league-phase", "group-stage"].includes(g.round),
    ) || [],
    (g) =>
      g.round === "fourth-round" && competition.code === "eng.league_cup"
        ? stages[1]
        : round(g.round),
  );
}
function cupProgress(competition) {
  let r = rounds(competition),
    winner = r.Final?.find((m) => m.done)?.teams.find((team) => team.win);
  return winner
    ? "Winners: " + winner.name
    : Object.keys(r).at(-1) || "Knockout Round Playoffs to come";
}

export { rounds, cupProgress, stages };
