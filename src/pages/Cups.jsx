import { competitionNames } from "../utils/football.js";
import { Dropdown } from "../components/Dropdown.jsx";
import { cupProgress } from "../utils/rounds.js";
import { Bracket } from "../components/Bracket.jsx";

// Shows the selected cup and its bracket, including Champions League play-offs.
export function Cups({ cup, data, select }) {
  const competition = data[cup];
  return (
    <>
      <Dropdown
        className="select card"
        label="Choose a cup"
        value={cup}
        onChange={select}
        sub={competition.season}
        options={data.flatMap((feed, id) =>
          id < 4 || !feed
            ? []
            : [
                {
                  id,
                  name:
                    id === 4
                      ? "Champions League knockout"
                      : competitionNames[id],
                  sub: cupProgress(feed),
                },
              ],
        )}
      />
      <Bracket
        key={cup}
        cup={cup}
        competition={competition}
        isChampionsLeague={cup === 4}
      />
    </>
  );
}
