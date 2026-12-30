import { useContext } from "react";
import { MatchContext } from "./MatchStatus.jsx";
import { codes, competitionNames } from "../data/competitions.mjs";
import { tr } from "../utils/i18n.js";

function record(team, feed, kickoff) {
  const row = feed.table?.find((t) => t.id === team.id);
  const games = feed.file
    ? []
    : feed.games.filter(
        (g) =>
          g.done &&
          g.date < kickoff &&
          g.teams.some((t) => t.id === team.id) &&
          g.teams.every((t) => t.score != null && /^\d+$/.test(t.score)),
      );
  const goals = (g) => Number(g.teams.find((t) => t.id === team.id).score);
  const outcome = (g) =>
    Math.sign(goals(g) - Number(g.teams.find((t) => t.id !== team.id).score));
  function split(i) {
    const subset = games.filter((g) => g.teams[i].id === team.id);
    if (subset.length)
      return [1, 0, -1]
        .map((r) => subset.filter((g) => outcome(g) === r).length)
        .join(" · ");
  }
  return [
    row?.stats[0],
    row?.stats[8],
    games
      .slice(-5)
      .map((g) => tr(["L", "D", "W"][outcome(g) + 1]))
      .join(" ") || row?.form?.slice(-5).map(tr).join(" "),
    split(0),
    split(1),
    games.length
      ? (games.reduce((sum, g) => sum + goals(g), 0) / games.length).toFixed(2)
      : undefined,
  ];
}
const labels = [
  "Position",
  "Points",
  "Last five",
  "At home",
  "Away",
  "Goals per game",
];
export function Preview({ game, code }) {
  const { data } = useContext(MatchContext);
  const index = codes.indexOf(code);
  const sides = game.teams.map((t) => record(t, data[index], game.date));
  if (!sides.some((side) => side.some((v) => v != null && v !== "")))
    return null;
  return (
    <section className="game-panel preview-stats">
      <h3>{tr("Match preview")}</h3>
      <small>{competitionNames[index]}</small>
      {labels.map(
        (label, i) =>
          sides.some((s) => s[i] != null && s[i] !== "") && (
            <div key={label}>
              <b>{sides[0][i]}</b>
              <span>{tr(label)}</span>
              <b>{sides[1][i]}</b>
            </div>
          ),
      )}
      {sides.some((s) => s[3] || s[4]) && (
        <small>{tr("Wins · Draws · Losses")}</small>
      )}
    </section>
  );
}
