import { usePresence, scrollBehavior } from "../utils/motion.js";
import { useRemembered } from "../utils/useRemembered.js";
import { date } from "../utils/football.js";
import { rounds, cupProgress, stages } from "../utils/rounds.js";
import { useState } from "react";
import { Tabs } from "./Tabs.jsx";
import { CompetitionSelector } from "./CompetitionSelector.jsx";
import { Sheet } from "./Sheet.jsx";
import { PickerOption } from "./PickerOption.jsx";
import { KnockoutGuide } from "./KnockoutGuide.jsx";
import { CupTie } from "./CupTie.jsx";

function range(games) {
  const a = new Date(games[0].date),
    b = new Date(games.at(-1).date);
  const first = date(a, { month: "short", day: "numeric" });
  return a.toDateString() === b.toDateString()
    ? first
    : first +
        "–" +
        (a.getMonth() === b.getMonth()
          ? b.getDate()
          : date(b, { month: "short", day: "numeric" }));
}
// Builds swipeable rounds from the selected cup or Champions League fixtures.
export function Bracket({ competition, cup = 4, isChampionsLeague }) {
  let gamesByRound = rounds(competition),
    keys = Object.keys(gamesByRound),
    columns = isChampionsLeague
      ? stages
      : keys.length === 1 && keys[0] === "Final"
        ? ["Final"]
        : stages.slice(
            keys.includes("Semi-finals") && !keys.includes("Quarter-finals")
              ? 3
              : 1,
          );
  let all = [...new Set([...keys, ...columns])],
    [tab, setTab] = useRemembered("bracket." + cup, 0, (value) =>
      [0, 1].includes(value),
    ),
    [selectedRound, setRound] = useRemembered(
      "round." + cup,
      keys.at(-1) || all[0],
      (value) => all.includes(value),
    ),
    [sheetOpen, setSheetOpen] = useState(false),
    [focus, setFocus] = useState(-1);
  const { present: sheet, ref: shade, closing } = usePresence(sheetOpen);
  return (
    <>
      <Tabs items={["Bracket", "All rounds"]} value={tab} onChange={setTab} />
      {isChampionsLeague && <KnockoutGuide />}
      {cupProgress(competition).startsWith("Winners") && (
        <h3>{cupProgress(competition)}</h3>
      )}
      {tab ? (
        <>
          <CompetitionSelector
            title={selectedRound}
            sub={
              gamesByRound[selectedRound]
                ? date(gamesByRound[selectedRound][0].date)
                : "Not drawn yet"
            }
            click={() => setSheetOpen(true)}
          />
          {gamesByRound[selectedRound]?.map((match, i) => (
            <CupTie key={selectedRound + i} match={match} />
          )) || (
            <p className="card">Not drawn yet — this round is still to come.</p>
          )}
          {sheet && (
            <Sheet
              shade={shade}
              closing={closing}
              title="Choose a round"
              close={() => setSheetOpen(false)}
            >
              {all.map((s) => (
                <PickerOption
                  key={s}
                  title={s}
                  selected={s === selectedRound}
                  click={() => {
                    setRound(s);
                    setSheetOpen(false);
                  }}
                />
              ))}
            </Sheet>
          )}
        </>
      ) : (
        <>
          <Tabs
            items={columns}
            value={focus}
            className="chips"
            onChange={(i) => {
              setFocus(i);
              document.getElementById("round" + i).scrollIntoView({
                behavior: scrollBehavior(),
                inline: "start",
                block: "nearest",
              });
            }}
          />
          <div className="bracket">
            {columns.map((s, i) => (
              <section id={"round" + i} key={s}>
                <b>{s}</b>
                <small>
                  {gamesByRound[s] ? range(gamesByRound[s]) : "Not drawn yet"}
                </small>
                <div className="ties">
                  {(
                    gamesByRound[s] ||
                    Array.from({ length: 2 ** (columns.length - i - 1) })
                  ).map((match, j) => (
                    <CupTie key={j} match={match} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
