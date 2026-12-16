import { competitionNames } from "../utils/football.js";
import { CompetitionSelector } from "../components/CompetitionSelector.jsx";
import { Bracket } from "../components/Bracket.jsx";

// Shows the selected cup and its bracket, including Champions League play-offs.
export function Cups({ cup, competition, setModal }) {
  return (
    <>
      <div>
        <CompetitionSelector
          title={
            cup === 4 ? "Champions League knockout" : competitionNames[cup]
          }
          sub={competition.season}
          click={() => setModal("Choose a cup")}
        />
      </div>
      <Bracket
        key={cup}
        cup={cup}
        competition={competition}
        isChampionsLeague={cup === 4}
      />
    </>
  );
}
