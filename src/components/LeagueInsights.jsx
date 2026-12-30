import { useMemo, useState } from "react";
import { Action, EmptyState } from "@anish-thapa4/forma";
import { ChevronDown } from "lucide-react";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { Dropdown } from "./Dropdown.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { Disclosure } from "./Disclosure.jsx";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import {
  leagueRankings,
  leagueResults,
} from "../utils/season/leagueInsights.mjs";
import "../styles/LeagueInsights.css";

const periods = [
  { id: 5, name: "Last 5" },
  { id: 10, name: "Last 10" },
  { id: 0, name: "Season" },
];
const metrics = [
  { id: "points", name: "Points", label: "Pts" },
  { id: "ppg", name: "Points per match", label: "PPG" },
  { id: "goals", name: "Goals for", label: "GF" },
  { id: "against", name: "Goals against", label: "GA" },
  { id: "clean", name: "Clean sheets", label: "CS" },
];

export default function LeagueInsights({
  competition,
  title,
  trackedIds,
  close,
}) {
  const { results, days, incomplete } = useMemo(
    () => leagueResults(competition),
    [competition],
  );
  const [venue, setVenue] = useState(0);
  const [limit, setLimit] = useState(5);
  const [metric, setMetric] = useState("points");
  const [cutoff, setCutoff] = useState(null);
  const [expanded, expand] = useState(null);

  // Follow the latest day as results arrive unless the reader has rewound.
  const last = days.length - 1;
  const selected =
    cutoff === null
      ? last
      : Math.max(
          0,
          days.findLastIndex((day) => day <= cutoff),
        );
  const through = days[selected];
  const rows = leagueRankings(competition.table, results, {
    through,
    venue,
    limit,
    metric,
  });
  const sort = metrics.find((option) => option.id === metric);
  const label = days.length ? date(through, { dateStyle: "medium" }) : "";
  function reset() {
    setVenue(0);
    setLimit(5);
    setMetric("points");
    setCutoff(null);
    expand(null);
  }

  return (
    <Sheet title="League insights" close={close}>
      <section className="league-insights">
        <header>
          <b>
            {title} · {competition.season}
          </b>
          <Action
            onClick={reset}
            disabled={
              !venue &&
              limit === 5 &&
              metric === "points" &&
              cutoff === null &&
              !expanded
            }
          >
            {tr("Reset")}
          </Action>
        </header>
        {days.length === 0 ? (
          <EmptyState title={tr("No completed matches yet.")} />
        ) : (
          <>
            <Tabs
              label="Venue"
              items={["All", "At home", "Away"]}
              value={venue}
              onChange={setVenue}
            />
            <div className="insight-filters">
              <Dropdown
                label="Matches"
                value={limit}
                onChange={setLimit}
                options={periods}
              />
              <Dropdown
                label="Rank by"
                value={metric}
                onChange={setMetric}
                options={metrics}
              />
            </div>
            <label className="insight-date">
              <span>
                {tr("Through")} <b>{label}</b>
              </span>
              <input
                type="range"
                min={0}
                max={last}
                value={selected}
                disabled={!last}
                aria-label={tr("Through")}
                aria-valuetext={label}
                onChange={(e) => {
                  const index = e.target.valueAsNumber;
                  setCutoff(index === last ? null : days[index]);
                }}
              />
            </label>
            <small>
              {incomplete && <b>{tr("Some results are missing.")} </b>}
              {tr(
                "Results only. Deductions and official tie-breaks are excluded.",
              )}
            </small>
            <div className="insight-table">
              <div className="insight-line" aria-hidden="true">
                <span>#</span>
                <span>{tr("Club")}</span>
                <span className="insight-played">P</span>
                <span>{tr("W")}</span>
                <span>{tr("D")}</span>
                <span>{tr("L")}</span>
                <span className="insight-gd">{tr("GD")}</span>
                <span title={tr(sort.name)}>{tr(sort.label)}</span>
              </div>
              <ol>
                {rows.map((row, i) => (
                  <li
                    key={row.team.id}
                    data-followed={trackedIds.includes(row.team.id)}
                  >
                    <button
                      className="insight-line"
                      aria-expanded={expanded === row.team.id}
                      onClick={() =>
                        expand(expanded === row.team.id ? null : row.team.id)
                      }
                    >
                      <span>{i + 1}</span>
                      <span className="insight-club">
                        <ClubCrest team={row.team} size={22} />
                        {row.team.name}
                      </span>
                      <span className="insight-played">
                        <span className="sr-only">{tr("Matches played")}</span>
                        {row.matches.length}
                      </span>
                      <span>
                        <span className="sr-only">
                          {tr("Wins · Draws · Losses")}
                        </span>
                        {row.wins}
                      </span>
                      <span>{row.draws}</span>
                      <span>{row.losses}</span>
                      <span className="insight-gd">
                        <span className="sr-only">{tr("GD")}</span>
                        {row.gd > 0 ? "+" : ""}
                        {row.gd}
                      </span>
                      <b>
                        <span className="sr-only">{tr(sort.name)}</span>
                        {displayValue(row, metric)}
                      </b>
                      <ChevronDown size={14} />
                    </button>
                    <Disclosure open={expanded === row.team.id}>
                      <ClubResults row={row} />
                    </Disclosure>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </section>
    </Sheet>
  );
}

function displayValue(row, metric) {
  return metric === "ppg" ? row.ppg.toFixed(2) : row[metric];
}

function ClubResults({ row }) {
  return (
    <div className="insight-results">
      <small>
        {tr("Club score first")} · {tr("Latest first")}
      </small>
      {row.matches.toReversed().map((game) => {
        const side = game.teams[0].id === row.team.id ? 0 : 1;
        const opponent = game.teams[1 - side];
        const score = game.teams[side].score;
        const outcome = ["L", "D", "W"][Math.sign(score - opponent.score) + 1];
        return (
          <div key={game.eventId ?? game.date}>
            <time dateTime={game.date}>
              {date(game.date, { month: "short", day: "numeric" })}
            </time>
            <span>
              {tr(side ? "Away at" : "Home vs")} {opponent.name}
            </span>
            <b>
              {score}–{opponent.score}
            </b>
            <span className={outcome}>{tr(outcome)}</span>
          </div>
        );
      })}
    </div>
  );
}
