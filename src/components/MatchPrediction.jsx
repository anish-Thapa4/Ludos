import { useContext } from "react";
import { MatchContext } from "./MatchStatus.jsx";
import { useArchive, current } from "../data/season.js";
import { domestic, codes } from "../data/competitions.mjs";
import { estimate, resultsBefore } from "../utils/season/estimate.mjs";
import { predictionLocked } from "../utils/season/predictions.mjs";
import { tr } from "../utils/i18n.js";
import ScorePick from "./ScorePick.jsx";

function Odds({ game, feed, index }) {
  const last = useArchive(index, current - 1);
  if (!last.feed) return null;
  const chances = estimate(
    game,
    feed.games,
    resultsBefore(last.feed?.games ?? [], game.date),
  );
  if (!chances) return null;
  const percentages = chances.map((p) => Math.round(p * 100));
  percentages[chances.indexOf(Math.max(...chances))] +=
    100 - percentages.reduce((a, b) => a + b);
  return (
    <div className="estimate">
      <small>{tr("Estimated chances")}</small>
      <div className="chance-bar" aria-hidden="true">
        {percentages.map((n, i) => (
          <i key={i} style={{ flex: n }} />
        ))}
      </div>
      <div className="chance-labels">
        {[game.teams[0].name, tr("Draw"), game.teams[1].name].map(
          (label, i) => (
            <span key={i}>
              {label}
              <b>{percentages[i]}%</b>
            </span>
          ),
        )}
      </div>
    </div>
  );
}
export function MatchPrediction({ code, game }) {
  const { data } = useContext(MatchContext);
  const index = codes.indexOf(code),
    feed = data[index];
  if (!feed || feed.file || predictionLocked(game)) return null;
  return (
    <section className="game-panel match-pick">
      <h3>{tr("Your prediction")}</h3>
      <ScorePick game={game} feed={feed} expanded />
      {domestic.includes(index) && <Odds {...{ game, feed, index }} />}
    </section>
  );
}
