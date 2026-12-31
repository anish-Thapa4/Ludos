import "../styles/brackets.css";
import "./cups.css";
import { european } from "../data/competitions.mjs";
import { competitionNames } from "../utils/football.js";
import { CupPicker } from "./CupPicker.jsx";

import { Bracket } from "../components/Bracket.jsx";

/**
 * Renders the cup competition selector and knockout bracket view, including European play-off ties.
 * @param props
 */
export function Cups({ cup, competition, picker, select }) {
  return (
    <>
      <h1 className="mobile">Cups</h1>
      <h1 className="sr-only">
        {competitionNames[cup]} {competition.season} knockout bracket
      </h1>
      <div className="cup-controls">
        <CupPicker {...{ cup, select }} />
        {picker}
      </div>
      {cup === 20 && <h2>MLS Cup Playoffs</h2>}
      <Bracket
        key={cup + "-" + competition.year}
        cup={cup}
        competition={competition}
        isEuropean={european.includes(cup)}
      />
    </>
  );
}
