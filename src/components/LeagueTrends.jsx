import { useMemo, useState } from "react";
import { Accordion, Action, Loading, Slider } from "@anish-thapa4/forma";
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

const hints = {
  points:
    "A win earns 3 points, a draw 1 and a loss 0. Two wins and a draw give 7 points.",
  position:
    "First place is at the top. A rising line means the club moved closer to first place.",
  gd: "Subtract goals conceded from goals scored. Scoring 8 and conceding 5 gives +3.",
  goals: "Total goals scored by the club. Higher means more goals.",
  against: "Total goals the club conceded. Fewer is better.",
  clean:
    "Matches in which the club conceded no goals. A 0–0 draw counts for both clubs.",
  ppg: "Divide points by games played. A club with 10 points from 5 games averages 2 per match.",
};

export function MetricHint({ metric }) {
  return <small className="insight-hint">{tr(hints[metric])}</small>;
}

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
      <MetricHint metric={metric} />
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
  const ticks = [...new Set([0, Math.round(last / 2), last])];
  function select(value) {
    move(value === last ? null : value);
  }
  function inspect(event) {
    if (!event.isPrimary || !last) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - left) / width));
    select(Math.round(fraction * last));
  }
  return (
    <section className="insight-card">
      <div className="insight-legend" aria-live="polite" aria-atomic="true">
        <span className="sr-only">
          {label} · {tr("Matches played")} {index + 1}
        </span>
        {series.map(({ label, points }, i) => (
          <div key={i}>
            <i aria-hidden="true" />
            <span>{label}</span>
            <strong>{points[index][metric]}</strong>
          </div>
        ))}
      </div>
      <div
        className="insight-chart"
        aria-hidden="true"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          inspect(event);
        }}
        onPointerMove={(event) => {
          if (
            event.pointerType === "mouse" ||
            event.currentTarget.hasPointerCapture(event.pointerId)
          )
            inspect(event);
        }}
      >
        <span>{reversed ? min : max}</span>
        <span>{reversed ? max : min}</span>
        {ticks.map((t) => (
          <b key={t} style={{ left: x(t) + "%" }}>
            {t + 1}
          </b>
        ))}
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
      <Slider
        label={tr("Matches played")}
        min={1}
        max={count}
        value={index + 1}
        disabled={count === 1}
        format={(n) => n + " / " + count}
        onChange={(n) => select(n - 1)}
      />
      <small>
        {tr(
          "Tap or drag across the chart to see the totals and results after each game.",
        )}
      </small>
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
      <div className="insight-guide">
        <Accordion
          items={[
            {
              title: tr("View chart data"),
              content: (
                <>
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
                          <th scope="row">
                            <Action
                              type="button"
                              aria-pressed={index === i}
                              aria-label={
                                tr("Matches played") + " · " + (i + 1)
                              }
                              onClick={() => select(i)}
                            >
                              {i + 1}
                            </Action>
                          </th>
                          {series.map((s) => (
                            <td key={s.label}>{s.points[i][metric]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ),
            },
          ]}
        />
      </div>
      <a className="insight-lesson" href="./learn/#reading-trends">
        {tr("Learn")} · {tr("Trends")}
      </a>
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
      <small>
        {tr(
          "This covers the whole league. A 2–1 result counts as both a home win and a one-goal win, so the percentages overlap.",
        )}
      </small>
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
