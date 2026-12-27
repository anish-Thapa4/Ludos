import { Dropdown } from "./Dropdown.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { Segments } from "./Tabs.jsx";
import { tr } from "../utils/i18n.js";
import { useState } from "react";
import { Action, Badge } from "@anish-thapa4/forma";
import { Share } from "./Season.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { simulate } from "../utils/season/simulation.mjs";
import { trackEvent } from "../utils/appEvents.js";
function Team({ team }) {
  return (
    <span className="sim-team">
      <ClubCrest team={team} size={21} />
      {team.name}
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
  selectWeek,
  fixtures,
  picks,
  setPicks,
  path,
  counted,
}) {
  const [view, select] = useState("Picks");
  const count = Object.values(picks).filter(Boolean).length;
  const teams = new Map(competition.table.map((t) => [t.id, t]));
  function choose(i, value) {
    if (!counted.current) {
      trackEvent("simulator_use");
      counted.current = true;
    }
    setPicks({ ...picks, [i]: picks[i] === value ? null : value });
  }
  return (
    <section className="card sim-panel">
      <div className="sim-tools">
        <div>
          <Dropdown
            label="Simulation week"
            value={week}
            onChange={selectWeek}
            options={[
              { id: "next", name: "Next round" },
              ...weeks.map((id) => ({
                id,
                name:
                  "Week of " +
                  new Date(id + "T12:00:00Z").toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  }),
              })),
            ]}
          />
          <small aria-live="polite">
            {count} of {fixtures.length} picked
          </small>
        </div>
        <Action className="pill" disabled={!count} onClick={() => setPicks({})}>
          {tr("Reset")}
        </Action>
        <Share pageType="league" path={path} className="pill" />
      </div>
      <progress
        aria-label="Picks complete"
        max={fixtures.length}
        value={count}
      />{" "}
      <Segments
        shortTooltip
        label="Simulation view"
        values={["Picks", "Projected table"]}
        value={view}
        onChange={select}
      />
      <div
        key={view}
        className="scroll-list"
        role="region"
        aria-label={view}
        tabIndex={0}
      >
        {view === "Picks" ? (
          <>
            <small>{tr("Pick a winner or a draw. Tap again to clear.")}</small>
            {fixtures.map(({ teams: [home, away] }, i) => (
              <fieldset
                ref={revealOnEntry}
                key={i}
                aria-label={home.name + " vs " + away.name}
              >
                {["H", "D", "A"].map((value, j) => {
                  const team = [home, null, away][j];
                  return (
                    <Action
                      key={value}
                      className={picks[i] === value ? "on" : ""}
                      aria-pressed={picks[i] === value}
                      onClick={() => choose(i, value)}
                    >
                      {team ? <Team team={team} /> : "Draw"}
                    </Action>
                  );
                })}
              </fieldset>
            ))}
          </>
        ) : (
          <>
            <small>
              {tr(
                "Projected table — assumes 1–0 wins. Ties broken by goal difference.",
              )}
            </small>
            <table aria-label="Projected standings">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{tr("Club")}</th>
                  <th>Move</th>
                  <th>GD</th>
                  <th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {simulate(competition.table, fixtures, picks).map((t) => {
                  const move = t.rank - t.projectedRank;
                  return (
                    <tr key={t.id}>
                      <td>{t.projectedRank}</td>
                      <td>
                        <Team team={teams.get(t.id)} />
                      </td>
                      <td>
                        {move ? (
                          <Badge>
                            {move > 0 ? "↑" : "↓"}
                            {Math.abs(move)}
                          </Badge>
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
    </section>
  );
}
