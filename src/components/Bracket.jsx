import { tr } from "../utils/i18n.js";
import { codes } from "../data/competitions.mjs";
import { Trophy as EmptyIcon, ChevronRight, Trophy } from "lucide-react";
import { EmptyState, Badge } from "@anish-thapa4/forma";
import { scrollBehavior } from "../utils/motion.js";
import { useRemembered } from "../utils/useRemembered.js";
import { date } from "../utils/football.js";
import { rounds, bracketColumns, twoLegTies } from "../utils/rounds.mjs";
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
  // All three European competitions play two-legged ties before the
  // single-match final, and all three have saved match details.
  const twoLegged = (round) =>
    isEuropean && columns.includes(round) && round !== "Final";
  function cards(round) {
    const count = 2 ** (columns.length - columns.indexOf(round) - 1);
    const games = gamesByRound[round];
    if (twoLegged(round)) {
      const ties = games
        ? twoLegTies(games)
        : Array.from({ length: count }, () => []);
      return ties.map((legs, i) => (
        <CupTie key={round + i} legs={legs} code={codes[cup]} />
      ));
    }
    return (games || Array.from({ length: count })).map((match, i) => (
      <CupTie key={round + i} match={match} code={codes[cup]} />
    ));
  }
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
  const [focus, setFocus] = useState(0);
  const empty = !keys.length && (
    <EmptyState icon={<EmptyIcon size={24} />} title="No knockout fixtures yet">
      Check again after the draw or choose another cup.
    </EmptyState>
  );
  if (!columns.length && !keys.length) return empty;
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
        <CupTie match={match} code={codes[cup]} />
      </section>
    );
  }
  return (
    <>
      {empty}
      <Tabs
        className="cup-mode"
        items={["Bracket", "All rounds"]}
        value={tab}
        onChange={setTab}
      />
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
            {gamesByRound[selectedRound] || twoLegged(selectedRound) ? (
              cards(selectedRound)
            ) : (
              <EmptyState icon={<EmptyIcon size={24} />} title="Not drawn yet">
                This round is still to come.
              </EmptyState>
            )}
          </div>
        </>
      ) : (
        <>
          <Tabs
            items={columns}
            value={focus}
            className="chips cup-stages"
            onChange={(i) => {
              setFocus(i);
              const target = document.getElementById("round" + i);
              const bracket = target.parentElement;
              bracket.scrollTo({
                top: 0,
                left: target.offsetLeft,
                behavior: scrollBehavior(),
              });
            }}
          />
          <div
            className="bracket"
            role="region"
            aria-label={tr("Knockout rounds")}
            onScroll={(event) => {
              const bar = event.currentTarget;
              if (bar.children[1]?.offsetLeft >= bar.clientWidth) {
                setFocus(
                  Math.round(bar.scrollLeft / bar.children[1].offsetLeft),
                );
              }
            }}
            tabIndex={0}
          >
            {columns.map((s, i) => (
              <section id={"round" + i} key={s}>
                <header className={i === focus ? "current-stage" : ""}>
                  <b>
                    {s}
                    {i < columns.length - 1 && (
                      <ChevronRight size={15} aria-hidden="true" />
                    )}
                  </b>
                  <small>
                    {gamesByRound[s]
                      ? roundDates(gamesByRound[s])
                      : 2 ** (columns.length - i - 1) +
                        (s === "Final" ? " match" : " ties") +
                        " · Not drawn yet"}
                  </small>
                </header>
                <div className="ties">{cards(s)}</div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
