import { revealOnEntry } from "../utils/motion.js";
import {
  competitionNames,
  statLabels,
  statDefinitions,
} from "../utils/football.js";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../components/KnockoutGuide.jsx";

// Uses current standings to explain table columns and qualification places.
export function Learn({ data }) {
  return (
    <>
      <h1>How it all works</h1>
      <p>
        The reference for when a column, a colour or a competition slips your
        mind. The places under each league are read from the live table, so they
        are this season’s lines, not a textbook’s.
      </p>
      <h2>Reading a table</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {statLabels.map((x, i) => (
          <div ref={revealOnEntry} className="card pad" key={x}>
            <h1>{x}</h1>
            <p>{statDefinitions[i]}</p>
          </div>
        ))}
      </div>
      <h2>Qualification colours</h2>
      <p>
        Blue sends clubs to the Champions League, orange to the Europa League
        and green to the Conference League. Amber means a relegation play-off.
        Red means relegation. Cup winners and extra European places can shift
        these lines during the season.
      </p>
      {data.slice(0, 4).map((competition, i) => (
        <div ref={revealOnEntry} className="card pad" key={i}>
          <h3>{competitionNames[i]}</h3>
          <p>
            {competition.table.length} clubs · Each club plays the others home
            and away. The most points wins the title.
          </p>
          <QualificationLegend table={competition.table} places />
        </div>
      ))}
      <h2>Champions League</h2>
      <p>
        36 teams play eight league-phase matches each. Sky blue marks seeded
        play-off teams and violet marks unseeded teams.
      </p>
      <KnockoutGuide />
      <h2>Cups vs leagues</h2>
      <p>
        In a league, points accumulate across the season. In a cup, the winner
        of each tie advances. Two-legged ties use the combined score. Extra time
        and penalties can decide a draw. The last two teams play the final.
      </p>
    </>
  );
}
