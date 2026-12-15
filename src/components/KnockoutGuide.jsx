import { formatPosition } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

export function KnockoutGuide({ b }) {
  return (
    <>
      <div className="card explainer">
        {[
          [
            "1st–8th",
            "Straight through",
            "The top eight skip a round and go directly into the round of 16.",
          ],
          [
            "9th–24th",
            "Knockout play-offs",
            "Sixteen teams play two legs for the other eight round-of-16 places — 9th to 16th seeded, 17th to 24th unseeded.",
          ],
          [
            "25th–36th",
            "Eliminated",
            "The bottom twelve are out of Europe entirely.",
          ],
        ].map(([x, y, z], i) => (
          <div key={x}>
            <em style={{ background: ["#367aff", "#57cbff", "#fa2635"][i] }} />
            <h3>{x}</h3> <b>{y}</b>
            <p>{z}</p>
          </div>
        ))}
      </div>
      {b && (
        <div className="callout on">
          <ClubCrest team={b} size={17} />
          As it stands, Bayern are {formatPosition(b.stats[0])} · {b.zone}
        </div>
      )}
    </>
  );
}
