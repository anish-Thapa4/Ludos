import { tr } from "../utils/i18n.js";
import "./cups.css";
import { cups, european } from "../data/competitions.mjs";
import { competitionNames } from "../utils/football.js";
import { Dropdown } from "../components/Dropdown.jsx";

import { Bracket } from "../components/Bracket.jsx";

// Shows the selected cup and its bracket, including European play-offs.
export function Cups({ cup, competition, picker, select }) {
  return (
    <>
      <h1 className="sr-only">
        {competitionNames[cup]} {competition.season} knockout bracket
      </h1>
      <div className="cup-controls">
        <Dropdown
          className="select card"
          label={tr("Choose a cup")}
          value={cup}
          onChange={select}
          options={cups.map((id) => ({
            id,
            name: european.includes(id)
              ? competitionNames[id] + " knockout"
              : competitionNames[id],
          }))}
        />
        {picker}
      </div>
      <Bracket
        key={cup + "-" + competition.year}
        cup={cup}
        competition={competition}
        isEuropean={european.includes(cup)}
      />
    </>
  );
}
