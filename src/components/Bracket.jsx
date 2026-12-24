import { tr } from "../utils/i18n.js";
import { Trophy } from "lucide-react";
import { Badge } from "@anish-thapa4/forma";
import { scrollBehavior } from "../utils/motion.js";
import { useRemembered } from "../utils/useRemembered.js";
import { date } from "../utils/football.js";
import { rounds, bracketColumns } from "../utils/rounds.mjs";
import { useState } from "react";
import { Tabs } from "./Tabs.jsx";
import { Dropdown } from "./Dropdown.jsx";
import { KnockoutGuide } from "./KnockoutGuide.jsx";
import { CupTie } from "./CupTie.jsx";

/**
 * Formats a compact date range spanning the first and last fixtures in a knockout round.
 * @param games
 */
function roundDates(games) {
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
/**
 * Renders a cup competition's knockout bracket or round-by-round list, remembering the selected view per cup.
 * @param props
 */
export function Bracket({ competition, cup = 4, isEuropean }) {
  const grouped = !!competition.table?.[0]?.group;
  const gamesByRound = rounds(competition);
  const keys = Object.keys(gamesByRound);
  const columns = bracketColumns(keys, isEuropean, grouped);
  const finalWinner = gamesByRound.Final?.find((game) => game.done)?.teams.find(
    (team) => team.win,
  );
  const all = [...new Set([...keys, ...columns])];
  const [tab, setTab] = useRemembered(
    "bracket." + cup,
    !isEuropean && keys.length && !columns.some((c) => keys.includes(c))
      ? 1
      : 0,
    (value) => [0, 1].includes(value),
  );
  const [selectedRound, setRound] = useRemembered(
    "round." + cup + "." + competition.year,
    keys.at(-1) || all[0],
    (value) => all.includes(value),
  );
  const [focus, setFocus] = useState(-1);
  if (keys.length === 1 && gamesByRound.Final?.length === 1) {
    const match = gamesByRound.Final[0];
    const winner = match.teams.find((t) => t.win);
    return (
      <section className="cup-final">
        <div className="final-heading">
          <Trophy size={21} />
          <h2>{tr("Final")}</h2>
          {winner && <Badge>Winners: {winner.name}</Badge>}
        </div>
        <CupTie match={match} />
      </section>
    );
  }
  return (
    <>
      <Tabs items={["Bracket", "All rounds"]} value={tab} onChange={setTab} />
      {isEuropean && !grouped && <KnockoutGuide />}
      {finalWinner && (
        <h3 aria-level={2}>
          <Badge>{"Winners: " + finalWinner.name}</Badge>
        </h3>
      )}
      {tab ? (
        <>
          <Dropdown
            className="select card"
            label={tr("Choose a round")}
            value={selectedRound}
            options={all.map((name) => ({ id: name, name }))}
            onChange={setRound}
            sub={
              gamesByRound[selectedRound]
                ? date(gamesByRound[selectedRound][0].date)
                : "Not drawn yet"
            }
          />
          <div
            key={selectedRound}
            className="round-games scroll-list"
            role="region"
            aria-label={selectedRound}
            tabIndex={0}
          >
            {gamesByRound[selectedRound]?.map((match, i) => (
              <CupTie key={selectedRound + i} match={match} />
            )) || (
              <p className="card">
                Not drawn yet — this round is still to come.
              </p>
            )}
          </div>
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
          <div
            className="bracket"
            role="region"
            aria-label={tr("Knockout rounds")}
            tabIndex={0}
          >
            {columns.map((s, i) => (
              <section id={"round" + i} key={s}>
                <b>{s}</b>
                <small>
                  {gamesByRound[s]
                    ? roundDates(gamesByRound[s])
                    : "Not drawn yet"}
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
