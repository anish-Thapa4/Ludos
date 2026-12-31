import { useMemo, useState, useRef } from "react";
import "virtual:forma-reader.css";
import { Accordion, Action, EmptyState, Slider } from "@anish-thapa4/forma";
import { ChevronDown, Download } from "lucide-react";
import { openMatchDialog } from "./Dialog.jsx";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { Dropdown } from "./Dropdown.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { Disclosure } from "./Disclosure.jsx";
import { LeagueTrends, MetricHint } from "./LeagueTrends.jsx";
import { LeagueRace } from "./LeagueRace.jsx";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import {
  leagueRankings,
  leagueResults,
} from "../utils/season/leagueInsights.mjs";
import { leagueRecords } from "../utils/season/leagueAnalysis.mjs";
import { csvCell } from "../utils/season/pickInsights.mjs";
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
const records = [
  { id: "wins", name: "Longest winning run" },
  { id: "unbeaten", name: "Longest unbeaten run" },
  { id: "clean", name: "Longest clean sheet run" },
  { id: "win", name: "Biggest win" },
  { id: "loss", name: "Biggest defeat" },
  { id: "gain", name: "Form change · highest first" },
  { id: "drop", name: "Form change · lowest first" },
];
const venues = ["All", "At home", "Away"];

export default function LeagueInsights({
  competition,
  title,
  trackedIds,
  league,
  onGame,
  showStats,
  close,
}) {
  const data = useMemo(() => leagueResults(competition), [competition]);
  const { days, incomplete } = data;
  const [view, setView] = useState(() =>
    new URLSearchParams(location.search).get("insights") === "trends" ? 1 : 0,
  );
  const [club, setClub] = useState(
    () =>
      competition.table.find((t) => trackedIds.includes(t.id))?.id ??
      competition.table[0]?.id,
  );
  const [venue, setVenue] = useState(0);
  const [limit, setLimit] = useState(5);
  const [metric, setMetric] = useState("points");
  const [opponent, setOpponent] = useState("all");
  const [record, setRecord] = useState("wins");
  const [cutoff, setCutoff] = useState(null);
  const [expanded, expand] = useState(null);
  const top = useRef(null);
  const views = ["Table", "Trends", "Records"];
  if (!competition.archived) views.push("Race");
  const isTable = view === 0;
  const isRecords = view === 2;
  const filters = { venue, limit, metric, opponent };
  const last = days.length - 1;
  const selected =
    cutoff === null
      ? last
      : Math.max(
          0,
          days.findLastIndex((day) => day <= cutoff),
        );
  const through = days[selected];
  const label = days.length ? date(through, { dateStyle: "medium" }) : "";
  const clubs = useMemo(
    () => competition.table.toSorted((a, b) => a.name.localeCompare(b.name)),
    [competition.table],
  );
  function reset() {
    expand(null);
    setVenue(0);
    setLimit(5);
    setMetric("points");
    setOpponent("all");
    setCutoff(null);
    setRecord("wins");
    setView(0);
  }
  function compare(id) {
    setClub(id);
    setView(1);
    top.current.focus({ preventScroll: true });
    top.current.closest("dialog").scrollTop = 0;
  }
  function openGame(game) {
    openMatchDialog(close, onGame, game, league);
  }
  const actions = { showStats, openGame, compare };
  return (
    <Sheet title="League insights" close={close}>
      <section
        className="league-insights"
        aria-label={tr("League insights")}
        ref={top}
        tabIndex={-1}
      >
        <header>
          <b>
            {title} · {competition.season}
          </b>
          {(isTable || isRecords) && (
            <Action
              onClick={reset}
              disabled={
                !view &&
                !expanded &&
                !venue &&
                limit === 5 &&
                metric === "points" &&
                cutoff === null &&
                opponent === "all"
              }
            >
              {tr("Reset")}
            </Action>
          )}
        </header>
        {days.length === 0 ? (
          <EmptyState title={tr("No completed matches yet.")} />
        ) : (
          <>
            <Tabs
              label="Insights"
              className="insight-views"
              items={views}
              value={view}
              onChange={(value) => {
                expand(null);
                setView(value);
              }}
            />
            {(isTable || isRecords) && (
              <>
                <Slider
                  label={tr("Through")}
                  min={0}
                  max={last}
                  value={selected}
                  disabled={!last}
                  format={() => label}
                  onChange={(index) =>
                    setCutoff(index === last ? null : days[index])
                  }
                />
                {isTable ? (
                  <>
                    <Tabs
                      label="Venue"
                      items={venues}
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
                  </>
                ) : (
                  <Dropdown
                    label="Records"
                    value={record}
                    onChange={setRecord}
                    options={records}
                  />
                )}
              </>
            )}
            {view !== 3 && (
              <small className="insight-note">
                {incomplete && <b>{tr("Some results are missing.")} </b>}
                {tr(
                  "Results only. Deductions and official tie-breaks are excluded.",
                )}
              </small>
            )}
            {view === 1 ? (
              <LeagueTrends
                {...{
                  competition,
                  data,
                  league,
                  club,
                  setClub,
                  clubs,
                  showStats,
                  openGame,
                }}
              />
            ) : view === 3 ? (
              <LeagueRace
                {...{ competition, trackedIds, showStats, compare, club }}
              />
            ) : (
              <Rankings
                key={view}
                {...{
                  competition,
                  title,
                  through,
                  label,
                  clubs,
                  trackedIds,
                  actions,
                  filters,
                  expanded,
                  expand,
                  setOpponent,
                }}
                results={data.results}
                record={isRecords ? record : null}
              />
            )}
          </>
        )}
      </section>
    </Sheet>
  );
}

function Rankings({
  competition,
  title,
  through,
  label,
  clubs,
  trackedIds,
  actions,
  filters,
  expanded,
  expand,
  setOpponent,
  results,
  record,
}) {
  const { table } = competition;
  const { venue, limit, metric, opponent } = filters;
  const sort = metrics.find((option) => option.id === metric);
  const season = leagueRankings(table, results, { through });
  const half = table.length / 2;
  const ready = season.length === table.length;
  const options = [
    { id: "all", name: "All opponents" },
    { id: "upper", name: "Top half" },
    { id: "lower", name: "Bottom half" },
    ...clubs,
  ];
  const split = opponent === "upper" || opponent === "lower";
  const opponents =
    opponent === "all"
      ? undefined
      : split
        ? new Set(
            (opponent === "upper"
              ? season.slice(0, half)
              : season.slice(half)
            ).map((r) => r.team.id),
          )
        : new Set([opponent]);
  const rows = record
    ? leagueRecords(season, record)
    : leagueRankings(table, results, {
        through,
        venue,
        limit,
        metric,
        opponents,
      });
  const change = record === "gain" || record === "drop";
  const margin = record === "win" || record === "loss";
  const caption = record
    ? change
      ? "Points from the last five games compared with the previous five."
      : margin
        ? "Largest goal margin. All tied matches are included."
        : "Consecutive matches. The latest equal run is shown."
    : split
      ? ready
        ? "Opponents grouped by the full table on the selected date."
        : "Wait until every club has played."
      : null;
  const held = !record && split && !ready;
  return (
    <>
      {!record && (
        <Dropdown
          label="Opponents"
          value={opponent}
          onChange={setOpponent}
          options={options}
        />
      )}
      {!record && <MetricHint metric={metric} />}
      {caption && <small className="insight-note">{tr(caption)}</small>}
      <div className="insight-guide">
        <Accordion
          items={[
            {
              title: tr("How to read this"),
              content: (
                <>
                  {record ? (
                    <p>
                      {tr(
                        change
                          ? "A move from 6 to 10 means four more points in the latest five games. Clubs need ten results."
                          : margin
                            ? "A 4–1 score and a 3–0 score both have a margin of three goals."
                            : "An unbeaten run includes wins and draws. A clean sheet means conceding no goals, even in a draw.",
                      )}
                    </p>
                  ) : (
                    <>
                      <p>
                        {tr(
                          "Choose a date to rewind the table. Each club’s last matches are counted after filtering by venue and opponents.",
                        )}
                      </p>
                      <dl>
                        {[
                          ["P", "Matches played"],
                          [
                            ["W", "D", "L"].map(tr).join(" · "),
                            "Wins · Draws · Losses",
                          ],
                          ["GD", "Goal difference"],
                          ...metrics.map(({ label, name }) => [label, name]),
                        ].map(([key, name]) => (
                          <div key={key}>
                            <dt>{tr(key)}</dt>
                            <dd>{tr(name)}</dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  )}
                  <p>{tr("Select a club to see which results count.")}</p>
                  <a href="./learn/#table">
                    {tr("Learn")} · {tr("Table")}
                  </a>
                </>
              ),
            },
          ]}
        />
      </div>
      {!held &&
        (!rows.length ? (
          <EmptyState title={tr("No matching results.")} />
        ) : (
          <div className="insight-table">
            {!record && (
              <div className="insight-line" aria-hidden="true">
                <span>#</span>
                <span>{tr("Club")}</span>
                <span className="insight-played">{tr("P")}</span>
                <span>{tr("W")}</span>
                <span>{tr("D")}</span>
                <span>{tr("L")}</span>
                <span className="insight-gd">{tr("GD")}</span>
                <span title={tr(sort.name)}>{tr(sort.label)}</span>
              </div>
            )}
            <ol>
              {rows.map((row, i) => {
                const { team } = row;
                const open = expanded === team.id;
                return (
                  <li
                    key={team.id}
                    data-followed={trackedIds.includes(team.id)}
                  >
                    <Action
                      className={
                        "insight-line" + (record ? " record-line" : "")
                      }
                      aria-expanded={open}
                      onClick={() => expand(open ? null : team.id)}
                    >
                      <span>{i + 1}</span>
                      <span className="insight-club">
                        <ClubCrest team={team} size={22} />
                        {team.name}
                      </span>
                      {record ? (
                        <>
                          {change && (
                            <span>
                              {row.before} → {row.after}
                            </span>
                          )}
                          <b>
                            {change && row.value > 0 ? "+" : ""}
                            {row.value}
                          </b>
                        </>
                      ) : (
                        <>
                          <span className="insight-played">
                            <span className="sr-only">
                              {tr("Matches played")}
                            </span>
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
                            {metric === "ppg"
                              ? row.ppg.toLocaleString(
                                  document.documentElement.lang,
                                  {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  },
                                )
                              : row[metric]}
                          </b>
                        </>
                      )}
                      <ChevronDown size={14} />
                    </Action>
                    <Disclosure open={open}>
                      <ClubResults row={row} {...actions} />
                    </Disclosure>
                  </li>
                );
              })}
            </ol>
            {!record && (
              <Action
                className="pill"
                onClick={() =>
                  download(rows, competition, [
                    title,
                    competition.season,
                    label,
                    tr(venues[venue]),
                    tr(periods.find((o) => o.id === limit).name),
                    tr(options.find((o) => o.id === opponent).name),
                    tr(sort.name),
                  ])
                }
              >
                <Download size={16} />
                {tr("Download CSV")}
              </Action>
            )}
          </div>
        ))}
    </>
  );
}

function download(rows, competition, context) {
  const data = [
    [
      "Competition",
      "Season",
      "Through",
      "Venue",
      "Matches",
      "Opponents",
      "Rank by",
      "#",
      "Club",
      "Matches played",
      "W",
      "D",
      "L",
      "GF",
      "GA",
      "GD",
      "Pts",
      "PPG",
      "CS",
    ].map(tr),
    ...rows.map((r, i) => [
      ...context,
      i + 1,
      r.team.name,
      r.matches.length,
      r.wins,
      r.draws,
      r.losses,
      r.goals,
      r.against,
      r.gd,
      r.points,
      r.ppg.toFixed(2),
      r.clean,
    ]),
  ];
  const csv =
    data
      .map((row) =>
        row
          .map((cell) => (typeof cell === "number" ? cell : csvCell(cell)))
          .join(","),
      )
      .join("\r\n") + "\r\n";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "ludos-" + competition.code + "-" + competition.year + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function ClubResults({ row, compare, showStats, openGame }) {
  return (
    <div className="insight-results">
      <section className="insight-links">
        <Action className="pill" onClick={() => compare(row.team.id)}>
          {tr("Trends")}
        </Action>
        {showStats && (
          <Action className="pill" onClick={() => showStats(row.team.id)}>
            {tr("Show profile")}
          </Action>
        )}
      </section>
      <small>
        {tr("Club score first")} · {tr("Latest first")}
      </small>
      {row.matches.toReversed().map((game) => {
        const side = game.teams[0].id === row.team.id ? 0 : 1;
        const opponent = game.teams[1 - side];
        const score = game.teams[side].score;
        const outcome = ["L", "D", "W"][Math.sign(score - opponent.score) + 1];
        return (
          <Action
            key={game.eventId ?? game.date}
            aria-haspopup="dialog"
            onClick={() => openGame(game)}
          >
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
          </Action>
        );
      })}
    </div>
  );
}
