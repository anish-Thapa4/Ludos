import { useMemo, useState } from "react";
import { Action, Loading } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import { score } from "../utils/matchday.mjs";
import { current, useArchive, yearsFor } from "../data/season.js";
import { seasonLabel } from "../data/competitions.mjs";
import { leagueResults } from "../utils/season/leagueInsights.mjs";
import {
  clubProgress,
  leagueBalance,
} from "../utils/season/leagueAnalysis.mjs";
import { Dropdown } from "./Dropdown.jsx";
import { ClubCrest } from "./ClubCrest.jsx";

const metrics = [
  { id: "points", name: "Points" },
  { id: "position", name: "Position" },
  { id: "gd", name: "Goal difference" },
  { id: "goals", name: "Goals for" },
  { id: "against", name: "Goals against" },
  { id: "clean", name: "Clean sheets" },
];

export function LeagueTrends({
  competition,
  data,
  league,
  clubs,
  club,
  setClub,
  showStats,
  openGame,
}) {
  const [compare, setCompare] = useState(null);
  const [metric, setMetric] = useState("points");
  const team = clubs.find((t) => t.id === club) ?? clubs[0];
  const years = yearsFor(league).filter(
    (y) => y !== current && y !== competition.year,
  );
  const archived = years.includes(compare);
  const rivals = competition.table.filter((t) => t.id !== team.id);
  const other = rivals.find((t) => t.id === compare) ?? rivals[0];
  const { feed, error, retry } = useArchive(
    league,
    archived ? compare : current,
  );
  const previous = useMemo(() => feed && leagueResults(feed), [feed]);
  const first = useMemo(
    () => clubProgress(competition.table, data.results, team.id),
    [competition.table, data.results, team.id],
  );
  const second = useMemo(
    () =>
      archived
        ? previous
          ? clubProgress(feed.table, previous.results, team.id)
          : []
        : clubProgress(competition.table, data.results, other.id),
    [
      archived,
      team.id,
      other.id,
      previous,
      feed,
      competition.table,
      data.results,
    ],
  );

  const series = [
    { team, label: team.name, points: first },
    archived
      ? { team, label: seasonLabel(compare), points: second, archived: true }
      : { team: other, label: other.name, points: second },
  ];
  return (
    <div className="league-trends">
      <div className="insight-pair">
        <Dropdown
          label="Club"
          options={clubs}
          value={team.id}
          onChange={(id) => {
            if (!archived && id === other.id) setCompare(team.id);
            setClub(id);
          }}
        />
        <Dropdown
          label="Compare"
          options={[
            ...years.map((id) => ({
              id,
              name: seasonLabel(id),
              sub: team.name,
            })),
            ...clubs.filter((c) => c.id !== team.id),
          ]}
          value={archived ? compare : other.id}
          onChange={setCompare}
        />
      </div>
      <Dropdown
        label="Trends"
        value={metric}
        onChange={setMetric}
        options={metrics}
      />
      {archived && !feed ? (
        error ? (
          <p role="status">
            {tr("No season data available")}{" "}
            <Action className="pill" onClick={retry}>
              {tr("Retry")}
            </Action>
          </p>
        ) : (
          <Loading label={tr("Loading season…")} />
        )
      ) : (
        <>
          {previous?.incomplete && (
            <small>
              {seasonLabel(compare)} · {tr("Some results are missing.")}
            </small>
          )}
          {!first.length || !second.length ? (
            <p role="status">{tr("No matching results.")}</p>
          ) : (
            <ProgressChart {...{ series, metric, openGame, showStats }} />
          )}
          <Balance
            data={data}
            season={competition.season}
            previous={archived ? previous : null}
            other={archived ? seasonLabel(compare) : null}
          />
        </>
      )}
    </div>
  );
}

function ProgressChart({ series, metric, openGame, showStats }) {
  const [cursor, move] = useState(null);
  const count = Math.min(...series.map((s) => s.points.length));
  const last = count - 1;
  const index = Math.min(cursor ?? last, last);
  const values = series.flatMap((s) =>
    s.points.slice(0, count).map((point) => point[metric]),
  );
  const reversed = metric === "position";
  const min = reversed ? 1 : Math.min(0, ...values);
  const max = Math.max(min + 1, ...values);
  const x = (i) => (last ? (100 * i) / last : 50);
  const y = (n) => (100 * (reversed ? n - min : max - n)) / (max - min);
  const label = tr(metrics.find((option) => option.id === metric).name);
  const description = series
    .map((s) => s.label + " " + s.points[index][metric])
    .join(", ");
  return (
    <section className="insight-card">
      <div className="insight-legend" aria-live="polite">
        {series.map(({ label, points }, i) => (
          <div key={i}>
            <i aria-hidden="true" />
            <span>{label}</span>
            <strong>{points[index][metric]}</strong>
          </div>
        ))}
      </div>
      <div className="insight-chart" aria-hidden="true">
        <span>{reversed ? min : max}</span>
        <span>{reversed ? max : min}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {[0, 50, 100].map((n) => (
            <path
              key={n}
              d={"M0 " + n + "H100"}
              stroke="var(--line)"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {min < 0 && (
            <path
              d={"M0 " + y(0) + "H100"}
              stroke="var(--sub)"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {series.map(({ points }, i) => (
            <polyline
              key={i}
              points={points
                .slice(0, count)
                .map((p, j) => x(j) + "," + y(p[metric]))
                .join(" ")}
              stroke={i ? "var(--ink)" : "var(--series)"}
              strokeWidth={i ? 2 : 3}
              strokeDasharray={i ? "5 4" : undefined}
              fill="none"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path
            d={"M" + x(index) + " 0v100"}
            stroke="var(--sub)"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {series.map(({ points }, i) => (
          <i
            key={i}
            style={{
              left: x(index) + "%",
              top: y(points[index][metric]) + "%",
            }}
          />
        ))}
      </div>
      <label className="insight-date">
        <span>
          {tr("Matches played")}{" "}
          <b>
            {index + 1}/{count}
          </b>
        </span>
        <input
          type="range"
          min={1}
          max={count}
          value={index + 1}
          disabled={count === 1}
          aria-label={tr("Matches played")}
          aria-valuetext={index + 1 + " · " + label + " · " + description}
          onChange={(e) =>
            move(
              e.target.valueAsNumber === count
                ? null
                : e.target.valueAsNumber - 1,
            )
          }
        />
      </label>
      <small>
        {tr("Compared after the same number of matches.")}{" "}
        {reversed && tr("Position at the end of each match date.")}
      </small>
      {series.map(({ points, team, archived }, i) => {
        const { game } = points[index];
        const Match = archived ? "div" : "button";
        return (
          <div className="insight-game" key={i}>
            <ClubCrest team={team} size={24} />
            <Match
              {...(!archived && {
                onClick: () => openGame(game),
                "aria-haspopup": "dialog",
              })}
            >
              <small>{date(game.date, { dateStyle: "medium" })}</small>
              {game.teams[0].name} <b>{score(game)}</b> {game.teams[1].name}
            </Match>
            {showStats && !archived && (
              <Action
                aria-label={tr("Show profile") + " · " + team.name}
                onClick={() => showStats(team.id)}
              >
                {tr("Show profile")}
              </Action>
            )}
          </div>
        );
      })}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th>{tr("Matches played")}</th>
              {series.map((s) => (
                <th key={s.label}>{s.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: count }, (_, i) => (
              <tr key={i}>
                <th>{i + 1}</th>
                {series.map((s) => (
                  <td key={s.label}>{s.points[i][metric]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Balance({ data, season, previous, other }) {
  const count = Math.min(
    data.results.length,
    previous?.results.length ?? Infinity,
  );
  if (!count) return null;
  const samples = [data, previous]
    .filter(Boolean)
    .map((d) => leagueBalance(d.results.slice(0, count)));
  const percent = new Intl.NumberFormat(document.documentElement.lang, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  return (
    <section className="insight-card">
      <h3>{tr("League balance")}</h3>
      <small>
        {tr("Opening matches per season")} · {count}
      </small>
      <table>
        <thead>
          <tr>
            <th scope="col">{tr("League")}</th>
            <th scope="col">{season}</th>
            {previous && <th scope="col">{other}</th>}
          </tr>
        </thead>
        <tbody>
          {[
            ["goals", "Goals per game"],
            ["narrow", "One-goal wins"],
            ["draws", "Draws"],
            ["homeWins", "Home wins"],
            ["awayWins", "Away wins"],
          ].map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{tr(label)}</th>
              {samples.map((s, i) => (
                <td key={i}>
                  {key === "goals"
                    ? s.goals.toLocaleString(document.documentElement.lang, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : percent.format(s[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!previous && (
        <small>
          {tr(
            "Choose a season under Compare to see the same sample side by side.",
          )}
        </small>
      )}
    </section>
  );
}
