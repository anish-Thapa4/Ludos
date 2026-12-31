import { useState } from "react";
import { Action, EmptyState } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { raceBounds } from "../utils/season/leagueAnalysis.mjs";
import { ClubCrest } from "./ClubCrest.jsx";
import { Dropdown } from "./Dropdown.jsx";

export function LeagueRace({
  competition,
  trackedIds,
  showStats,
  compare,
  club,
}) {
  const [target, setTarget] = useState(1);
  const [selected, select] = useState(club);
  const options = competition.table.slice(0, -1).map((_, i) => ({
    id: i + 1,
    name: i ? tr("Top") + " " + (i + 1) : tr("First place"),
  }));
  const rows = raceBounds(competition.table, target);
  if (!rows.length)
    return <EmptyState title={tr("No season data available")} />;
  const focus = rows.find((r) => r.team.id === selected) ?? rows[0];
  function status(row) {
    if (row.best > target) return tr("Out of reach");
    if (row.worst <= target) return tr("Secured");
    if (row.needed === null) return tr("Unsettled");
    return "+" + row.needed + " " + tr("pts");
  }
  return (
    <div className="league-race">
      <div className="insight-pair">
        <Dropdown
          label="Target"
          options={options}
          value={target}
          onChange={setTarget}
        />
        <Dropdown
          label="Club"
          options={competition.table}
          value={focus.team.id}
          onChange={select}
        />
      </div>
      <section className="insight-card">
        <div className="insight-club">
          <ClubCrest team={focus.team} size={28} />
          <h3>{focus.team.name}</h3>
        </div>
        <dl aria-live="polite">
          <div>
            <dt>{tr("Games left")}</dt>
            <dd>{focus.left}</dd>
          </div>
          <div>
            <dt>{tr("Position bounds")}</dt>
            <dd>
              {focus.best}–{focus.worst}
            </dd>
          </div>
          <div>
            <dt>{tr("To secure")}</dt>
            <dd>{status(focus)}</dd>
          </div>
        </dl>
        <p className="insight-hint">
          <b>
            {tr("Maximum")} · {focus.points} + 3 × {focus.left} ={" "}
            {focus.maximum} {tr("pts")}
          </b>
          {tr(
            "This is the points total if the club wins every game left. The range shows the best and worst places allowed by the points limits.",
          )}
        </p>
        <div className="insight-links">
          <Action className="pill" onClick={() => compare(focus.team.id)}>
            {tr("Trends")}
          </Action>
          {showStats && (
            <Action className="pill" onClick={() => showStats(focus.team.id)}>
              {tr("Show profile")}
            </Action>
          )}
        </div>
      </section>
      <small>
        {tr(
          "Uses standings points and two games per opponent. Added points guarantee the target even if ties go against you.",
        )}
      </small>
      <small>
        {tr(
          "Each rival is considered separately. Bounds can be wide. Unsettled means these limits cannot decide the race.",
        )}
      </small>
      <a className="insight-lesson" href="./learn/#table">
        {tr("Learn")} · {tr("Table")}
      </a>
      <table>
        <thead>
          <tr>
            <th scope="col">{tr("Club")}</th>
            <th scope="col">{tr("Pts")}</th>
            <th scope="col">{tr("Maximum")}</th>
            <th scope="col">{tr("To secure")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.team.id}
              data-followed={trackedIds.includes(row.team.id)}
            >
              <th scope="row">
                <button
                  className="insight-club"
                  aria-pressed={focus === row}
                  onClick={() => select(row.team.id)}
                >
                  <ClubCrest team={row.team} size={20} />
                  {row.team.name}
                </button>
              </th>
              <td>{row.points}</td>
              <td>{row.maximum}</td>
              <td>{status(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
