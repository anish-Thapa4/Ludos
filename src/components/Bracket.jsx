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
  const dates = games.map((game) => Date.parse(game.date));
  const a = new Date(Math.min(...dates)),
    b = new Date(Math.max(...dates));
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
export function Bracket({ competition, cup = 4, isEuropean, tournament }) {
  const grouped = !!competition.table?.[0]?.group;
  const gamesByRound = tournament?.rounds ?? rounds(competition);
  const keys = Object.keys(gamesByRound);
  const columns =
    tournament?.columns ??
    (cup === 20
      ? [
          "Wild card",
          "Round one",
          "Conference semi-finals",
          "Conference finals",
          "Final",
        ].filter((stage) => keys.includes(stage))
      : cup === 22
        ? ["Quarter-finals", "Semi-finals", "Final"]
        : cup === 23
          ? [
              "Round One",
              "Round of 16",
              "Quarter-finals",
              "Semi-finals",
              "Final",
            ]
          : bracketColumns(keys, isEuropean, grouped));
  // All three European competitions play two-legged ties before the
  // single-match final, and all three have saved match details.
  const title = tournament?.title ?? ((stage) => stage);
  const twoLegged =
    tournament?.twoLegged ??
    ((round) =>
      (isEuropean || cup === 23) &&
      columns.includes(round) &&
      round !== "Final");
  function cards(round) {
    const count = 2 ** (columns.length - columns.indexOf(round) - 1);
    const games = gamesByRound[round];
    if (twoLegged(round)) {
      const ties = games
        ? twoLegTies(games)
        : Array.from({ length: count }, () => []);
      return ties.map((legs, i) => (
        <CupTie
          key={round + i}
          legs={legs}
          code={codes[cup]}
          openTie={tournament?.open}
        />
      ));
    }
    return (games || Array.from({ length: count })).map((match, i) => (
      <CupTie
        key={round + i}
        match={match}
        code={codes[cup]}
        openTie={tournament?.open}
      />
    ));
  }
  const finalWinner = gamesByRound.Final?.find((game) => game.done)?.teams.find(
    (team) => team.win,
  );
  const all = [
    ...new Set(tournament ? [...columns, ...keys] : [...keys, ...columns]),
  ];
  const [tab, setTab] = useRemembered(
    "bracket." + cup,
    !isEuropean && keys.length && !columns.some((c) => keys.includes(c))
      ? 1
      : 0,
    (value) => [0, 1].includes(value),
  );
  const [selectedRound, setRound] = useRemembered(
    "round." + cup + "." + competition.year,
    (tournament ? columns.find((stage) => gamesByRound[stage]) : keys.at(-1)) ||
      all[0],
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
        <CupTie match={match} code={codes[cup]} openTie={tournament?.open} />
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
      {!tournament && finalWinner && (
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
            options={all.map((name) => ({ id: name, name: title(name) }))}
            onChange={setRound}
            sub={
              gamesByRound[selectedRound]
                ? roundDates(gamesByRound[selectedRound])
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
            items={columns.map(title)}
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
                    {title(s)}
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
          {(tournament || cup === 22) &&
            keys
              .filter((stage) => !columns.includes(stage))
              .map((stage) => (
                <section key={stage}>
                  <h2>{title(stage)}</h2>
                  <div className="round-games">{cards(stage)}</div>
                </section>
              ))}
        </>
      )}
    </>
  );
}
