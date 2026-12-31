import { useState } from "react";
import { Slider } from "@anish-thapa4/forma";
import { Tabs } from "../../components/Tabs.jsx";
import { tr } from "../../utils/i18n.js";
import { competitionPath } from "../../data/routes.mjs";
import { current } from "../../data/season.js";
import { predictionPoints } from "../../utils/season/predictions.mjs";

export default function Practice({ id }) {
  const [value, change] = useState(0);
  const [games, setGames] = useState(3);
  if (id === "reading-trends") {
    const outcomes = [3, 1, 0, 3, 3];
    const points = outcomes.slice(0, games).reduce((sum, n) => sum + n, 0);
    return (
      <>
        <p>
          Try a five-game run. Watch what happens after the third match. A flat
          points line means the club lost, while its points per game fall
          because it has played another match.
        </p>
        <div className="lesson-worked">
          <div className="flex items-end gap-2 h-28" aria-hidden="true">
            {outcomes.map((_, i) => (
              <span
                key={i}
                className="flex-1 rounded-lg text-center text-label font-bold"
                style={{
                  height:
                    outcomes.slice(0, i + 1).reduce((a, b) => a + b, 0) * 10 +
                    "%",
                  background: i < games ? "var(--accent)" : "var(--card)",
                  color: i < games ? "var(--accent-ink)" : "var(--sub)",
                }}
              >
                {["W", "D", "L", "W", "W"][i]}
              </span>
            ))}
          </div>
          <Slider
            label={tr("Matches played")}
            min={1}
            max={5}
            value={games}
            onChange={setGames}
          />
          <strong aria-live="polite">
            {points} {tr("Points")} ÷ {games} = {(points / games).toFixed(2)}{" "}
            PPG
          </strong>
        </div>
        <p>
          Form change compares two blocks of five games. If a club earned six
          points in the first block and ten in the second, its form change is
          +4. Its league position still depends on everyone else.
        </p>
        <a href={competitionPath(0, current) + "?insights=trends"}>
          {tr("Trends")} →
        </a>
      </>
    );
  }
  if (id === "international")
    return (
      <>
        <p>
          A four-team group gives each team three opponents. Change the
          competition to see how the same group size creates a different
          schedule.
        </p>
        <div className="lesson-worked">
          <Tabs
            items={["Nations League", "EURO 2024", "World Cup"]}
            label="Competition"
            value={value}
            onChange={change}
          />
          <p aria-live="polite">
            {value === 2
              ? "At the 2026 World Cup, each team plays three group games. Two teams from each of 12 groups advance, plus the eight best third-place teams. That makes 32 teams in the first knockout round."
              : value
                ? "3 opponents × 1 meeting = 3 games. At EURO 2024, the top two in each of six groups and the four best third-place teams reached the round of 16."
                : "3 opponents × 2 meetings = 6 games. In 2026–27, the top two in each League A group reach the quarter-finals. Lower leagues compete for promotion."}
          </p>
          <a
            href={
              "./international/?edition=" +
              ["nations-2027", "euro-2024", "world-2026"][value]
            }
          >
            {tr("Groups")} →
          </a>
        </div>
        <p>
          In a knockout tie, the winner advances. The two legs of a Nations
          League quarter-final count together. At EURO 2024 each knockout tie
          was a single game. Shootout goals decide who advances and stay
          separate from the match score.
        </p>
        <a href="./international/?edition=qual-uefa">
          {tr("World Cup qualifiers")} →
        </a>
        <a href="./international/?edition=euro-2028">
          {tr("European Qualifiers")} →
        </a>
      </>
    );
  if (id === "comparing-players")
    return (
      <>
        <p>
          Imagine a forward with three goals and two assists. Keep those five
          contributions fixed and change the number of matches. How many games
          would bring the rate down to 0.5?
        </p>
        <div className="lesson-worked">
          <Slider
            label={tr("Matches played")}
            min={1}
            max={20}
            value={games}
            onChange={setGames}
          />
          <strong aria-live="polite">
            (3 + 2) ÷ {games} = {(5 / games).toFixed(2)} {tr("G+A per game")}
          </strong>
        </div>
        <p>
          When combining competitions, add all contributions and divide by all
          appearances. If one player scored twice in one cup match and twice in
          nine league games, the combined rate is 4 ÷ 10, or 0.4 goals per game.
        </p>
        <p>
          Club shares use the players on the published leader lists. A teammate
          outside those lists may also have scored.
        </p>
        <a href="./stats/#players">{tr("Player rankings")} →</a>
      </>
    );
  const examples = [
    [2, 1],
    [3, 1],
    [1, 1],
  ];
  const points = predictionPoints(
    { home: 2, away: 1 },
    { done: true, teams: examples[value].map((score) => ({ score })) },
  );
  return (
    <>
      <p>
        Imagine you predicted a 2–1 home win. Pick a final score below to see
        how Ludos awards points.
      </p>
      <div className="lesson-worked">
        <Tabs
          items={examples.map((pair) => pair.join(" – "))}
          label="Final score"
          value={value}
          onChange={change}
        />
        <p aria-live="polite">
          <strong>
            {tr("Points")} · {points}
          </strong>{" "}
          —{" "}
          {
            [
              "Both scores match.",
              "The home side won by a different score.",
              "The teams drew. You predicted a home win.",
            ][value]
          }
        </p>
      </div>
      <p>
        Accuracy counts how often you called the outcome correctly. If you got
        three winners right out of four games, that is 75% accuracy, even if
        none of the scores matched exactly.
      </p>
      <p>
        The bias report counts what you picked minus what happened. Look for a
        pattern over several weeks before changing your approach.
      </p>
      <a href="./my-clubs/?view=predictions">{tr("Season predictions")} →</a>
    </>
  );
}
