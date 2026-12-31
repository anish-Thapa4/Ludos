import { useState } from "react";
import { Bracket } from "../../components/Bracket.jsx";
import { Sheet } from "../../components/Sheet.jsx";
import { Fixtures, local, sides } from "./Fixtures.jsx";
import "../../styles/brackets.css";
import "../cups.css";

// Keep relegation ties and the bronze medal match separate from the title path.
const path = [
  "Round of 32",
  "Round of 16",
  "Quarter-finals",
  "Semi-finals",
  "Final",
];
function asMatch(game, name) {
  const score = game.pen ?? game.aggregate ?? game.result;
  return {
    source: game,
    date: game.date,
    state: game.result ? "finished" : "scheduled",
    done: Boolean(game.result),
    timeTBD: game.date.length === 10,
    teams: sides(game).map((id, i) => ({
      id,
      nation: id,
      name: name(id),
      score: game.result?.[i],
      pens: game.pen?.[i],
      win: score && score[i] > score[1 - i],
    })),
  };
}

export default function Knockout({ games, edition, context }) {
  const [tie, show] = useState(null);
  const rounds = Object.groupBy(
    games.map((game) => asMatch(game, context.name)),
    (match) => match.source.stage,
  );
  const columns = path.slice(path.findIndex((stage) => rounds[stage]));
  // Work back from the final. Both legs share a slot, even when the
  // winning side of a tie lost the first leg.
  for (let i = columns.length - 2; i >= 0; i--) {
    const next = rounds[columns[i + 1]];
    if (!next) continue;
    const teams = [...new Set(next.flatMap((match) => sides(match.source)))];
    const slot = (match) =>
      teams.findIndex((id) => sides(match.source).includes(id));
    rounds[columns[i]].sort((a, b) => slot(a) - slot(b));
  }
  const tournament = {
    rounds,
    columns,
    title: (stage) =>
      context.rounds[stage] ? local(context.rounds[stage]) : stage,
    twoLegged: (stage) =>
      stage.startsWith("Play-") ||
      (stage === "Quarter-finals" && edition.startsWith("nations")),
    open: (matches) =>
      show(matches.filter(Boolean).map((match) => match.source)),
  };
  return (
    <>
      <Bracket
        competition={{ year: edition }}
        cup={edition}
        tournament={tournament}
      />
      {tie && (
        <Sheet title={tournament.title(tie[0].stage)} close={() => show(null)}>
          <div className="national national-team">
            <Fixtures games={tie} {...context} expanded={tie.length === 1} />
          </div>
        </Sheet>
      )}
    </>
  );
}
