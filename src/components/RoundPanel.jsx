import "../styles/RoundPanel.css";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { date, time } from "../utils/football.js";
import { Dropdown } from "./Dropdown.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { Segments } from "./Tabs.jsx";
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState } from "react";
import { Loading, Action } from "@anish-thapa4/forma";
import { Share } from "./Season.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { simulate } from "../utils/season/simulation.mjs";
import { trackEvent } from "../utils/appEvents.js";
const Scenarios = lazy(() => import("./SeasonScenarios.jsx"));

function Team({ team }) {
  return (
    <span className="sim-team">
      <ClubCrest team={team} size={21} />
      <span>{team.name}</span>
    </span>
  );
}
/**
 * Interactive next-round simulator panel letting users pick H/D/A outcomes and view the projected league table.
 * @param props
 */
export default function RoundPanel({
  competition,
  week,
  weeks,
  next,
  hour12,
  selectWeek,
  fixtures,
  picks,
  setPicks,
  path,
  counted,
  saved,
  store,
  shared,
  finishPreview,
}) {
  const [view, select] = useState("Picks");
  const [reset, remember] = useState();
  const undo =
    reset &&
    reset.week === week &&
    reset.fixtures.every((g, i) => g === fixtures[i]);
  const count = Object.values(picks).filter(Boolean).length;
  // "Next round" can be exactly the same set as the first calendar week.
  const sameRound = (games) =>
    games.length === next.length && games.every((game, i) => game === next[i]);
  const selectedWeek = weeks[week] && sameRound(weeks[week]) ? "next" : week;
  const rounds = [
    { id: "next", name: tr("Next round"), games: next },
    ...Object.keys(weeks)
      .filter((id) => !sameRound(weeks[id]))
      .sort()
      .map((id) => ({
        id,
        name:
          tr("Week of") +
          " " +
          date(id + "T12:00:00Z", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
        games: weeks[id],
      })),
  ];
  const index = rounds.findIndex((round) => round.id === selectedWeek);
  const teams = new Map(competition.table.map((t) => [t.id, t]));
  function choose(i, value) {
    if (!counted.current) {
      trackEvent("simulator_use");
      counted.current = true;
    }
    remember(null);
    setPicks({ ...picks, [i]: picks[i] === value ? null : value });
  }
  return (
    <section className="card sim-panel">
      <Segments
        shortTooltip
        label={tr("Simulation view")}
        values={
          shared
            ? ["Picks", "Projected table"]
            : ["Picks", "Projected table", "Season"]
        }
        value={view}
        onChange={select}
      />
      {shared ? (
        <div className="sim-tools">
          <div>{tr("Replace this round with the shared picks?")}</div>
          <Action className="pill" onClick={() => finishPreview(false)}>
            {tr("Cancel")}
          </Action>
          <Action className="pill on" onClick={() => finishPreview(true)}>
            {tr("Save")}
          </Action>
        </div>
      ) : (
        view !== "Season" && (
          <>
            <div className="sim-week">
              <Action
                aria-label={tr("Previous week")}
                disabled={index === 0}
                onClick={() => selectWeek(rounds[index - 1].id)}
              >
                <ChevronLeft size={19} />
              </Action>
              <Dropdown
                label="Simulation week"
                value={selectedWeek}
                onChange={selectWeek}
                options={rounds.map(({ id, name, games }) => ({
                  id,
                  name,
                  sub:
                    games.length +
                    " " +
                    tr(games.length === 1 ? "match" : "matches"),
                }))}
              />
              <Action
                aria-label={tr("Next week")}
                disabled={index === rounds.length - 1}
                onClick={() => selectWeek(rounds[index + 1].id)}
              >
                <ChevronRight size={19} />
              </Action>
            </div>
            <div className="sim-tools">
              <div aria-live="polite">
                <b>
                  {tr("Picks")} · {count}/{fixtures.length}
                </b>
                <progress
                  aria-label={tr("Picks complete")}
                  max={fixtures.length}
                  value={count}
                />
              </div>
              <Action
                className="pill"
                disabled={!count && !undo}
                onClick={() => {
                  if (count) {
                    remember({ fixtures, week, picks });
                    setPicks({});
                  } else {
                    setPicks(reset.picks);
                    remember(null);
                  }
                }}
              >
                {tr(!count && undo ? "Undo" : "Reset")}
              </Action>
              <Share pageType="league" path={path} className="pill" />
            </div>
          </>
        )
      )}
      {view === "Season" ? (
        <Suspense fallback={<Loading label={tr("Loading season…")} />}>
          <Scenarios competition={competition} saved={saved} store={store} />
        </Suspense>
      ) : (
        <div
          key={view + week}
          className="scroll-list"
          role="region"
          aria-label={tr(view)}
          tabIndex={0}
        >
          {view === "Picks" ? (
            <>
              {!shared && (
                <small>
                  {tr("Pick a winner or a draw. Tap again to clear.")}
                </small>
              )}
              {fixtures.map((game, i) => {
                const [home, away] = game.teams;
                const kickoff =
                  date(game.date) + " · " + time(game.date, hour12);
                return (
                  <fieldset
                    ref={revealOnEntry}
                    key={game.eventId ?? game.date + home.id}
                    aria-label={
                      home.name + " vs " + away.name + " · " + kickoff
                    }
                  >
                    {game.date !== fixtures[i - 1]?.date && (
                      <legend>
                        <time dateTime={game.date}>{kickoff}</time>
                      </legend>
                    )}
                    {["H", "D", "A"].map((value, j) => {
                      const team = [home, null, away][j];
                      return (
                        <Action
                          key={value}
                          className={picks[i] === value ? "on" : ""}
                          aria-pressed={picks[i] === value}
                          aria-disabled={shared || undefined}
                          onClick={() => !shared && choose(i, value)}
                        >
                          {team ? <Team team={team} /> : tr("Draw")}
                          {picks[i] === value && (
                            <Check
                              size={13}
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          )}
                        </Action>
                      );
                    })}
                  </fieldset>
                );
              })}
            </>
          ) : (
            <>
              <small>
                {tr(
                  "Projected table — assumes 1–0 wins. Ties broken by goal difference.",
                )}
              </small>
              <table aria-label={tr("Projected standings")}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{tr("Club")}</th>
                    <th>{tr("Move")}</th>
                    <th>{tr("GD")}</th>
                    <th>{tr("Pts")}</th>
                  </tr>
                </thead>
                <tbody>
                  {simulate(competition.table, fixtures, picks).map((t) => {
                    const move = t.rank - t.projectedRank;
                    return (
                      <tr key={t.id} ref={revealOnEntry}>
                        <td>{t.projectedRank}</td>
                        <td>
                          <Team team={teams.get(t.id)} />
                        </td>
                        <td>
                          {move ? (
                            <span className={move > 0 ? "sim-up" : "sim-down"}>
                              {move > 0 ? "↑" : "↓"}
                              {Math.abs(move)}
                            </span>
                          ) : (
                            "–"
                          )}
                        </td>
                        <td>
                          {t.gd > 0 ? "+" : ""}
                          {t.gd}
                        </td>
                        <td>{t.pts}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </section>
  );
}
