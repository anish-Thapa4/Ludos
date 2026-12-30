// Rolling out-of-sample comparison. The baseline is fixed for each
// league-season using its preceding season's observed outcome rates.
import fs from "node:fs";
import { domestic, codes } from "../src/data/competitions.mjs";
import { estimate, resultsBefore } from "../src/utils/season/estimate.mjs";
const years = fs
  .readdirSync("public/archive")
  .filter((y) => /^\d{4}$/.test(y))
  .sort();
const load = (year, code) =>
  resultsBefore(
    JSON.parse(fs.readFileSync("public/archive/" + year + "/" + code + ".json"))
      .games,
    "9999-12-31",
  );
const outcome = (g) =>
  1 + Math.sign(Number(g.teams[1].score) - Number(g.teams[0].score));
const brier = (prediction, result) =>
  prediction.reduce((s, p, i) => s + (p - Number(result === i)) ** 2, 0);
let n = 0,
  baseline = 0,
  model = 0;
for (const i of domestic) {
  const code = codes[i];
  for (const year of years.slice(1)) {
    const past = load(Number(year) - 1, code),
      games = load(year, code);
    const rates = [0, 1, 2].map(
      (k) => past.filter((g) => outcome(g) === k).length / past.length,
    );
    for (const game of games) {
      const probabilities = estimate(game, games, past);
      baseline += brier(rates, outcome(game));
      model += brier(probabilities, outcome(game));
      n++;
    }
  }
}
console.log({
  n,
  years: years.slice(1),
  fixed: baseline / n,
  poisson: model / n,
});
if (!(model < baseline)) process.exitCode = 1;
