import { lazy, Suspense, useEffect, useState } from "react";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { Loading, Action, Badge } from "@anish-thapa4/forma";
import { Check, ChevronLeft, ChevronRight, Download } from "lucide-react";
import {
  codes,
  competitionNames,
  domestic,
  seasonLabel,
} from "../data/competitions.mjs";
import { unpack } from "../data/pack.mjs";
import { current } from "../data/season.js";
import { fetchCurrent, prepareCompetition } from "../data/feeds.js";
import { nextRound } from "../utils/season/standings.mjs";
import {
  fixtureMeta,
  predictionLocked,
  predictionPoints,
  resolveFixture,
} from "../utils/season/predictions.mjs";
import { pickSummary, picksCSV } from "../utils/season/pickInsights.mjs";
import { score } from "../utils/matchday.mjs";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import { Dropdown } from "./Dropdown.jsx";
import { Share } from "./Season.jsx";
import ScorePick, { usePicks } from "./ScorePick.jsx";
import "../styles/PickInsights.css";

const PickReports = lazy(() => import("./PickReports.jsx"));

function Pager({ page, count, change, children }) {
  return (
    <div className="pick-pager">
      <Action
        className="circle"
        aria-label={tr("Previous")}
        disabled={!page}
        onClick={() => change(page - 1)}
      >
        <ChevronLeft size={16} />
      </Action>
      <div>
        {children}
        <small>
          {page + 1} / {count}
        </small>
      </div>
      <Action
        className="circle"
        aria-label={tr("Next")}
        disabled={page >= count - 1}
        onClick={() => change(page + 1)}
      >
        <ChevronRight size={16} />
      </Action>
    </div>
  );
}

function Round({ data, primary }) {
  const picks = usePicks();
  const [page, change] = useState(0);
  const [index, select] = useState(
    () =>
      domestic.find((i) => data[i].table.some((t) => t.id === primary)) ?? 0,
  );
  const [loaded, setLoaded] = useState({});
  const entry = data[index];
  useEffect(() => {
    if (!entry.file) return;
    let active = true;
    fetchCurrent(index)
      .then((feed) => {
        if (active)
          setLoaded({ index, feed: prepareCompetition(feed, codes[index]) });
      })
      .catch(() => {
        if (active) setLoaded({ index, error: true });
      });
    return () => {
      active = false;
    };
  }, [index, entry.file]);
  const feed = !entry.file
    ? entry
    : loaded.index === index
      ? loaded.feed
      : null;
  const games = feed
    ? nextRound(feed.games.filter((g) => !predictionLocked(g)))
    : [];
  const position = Math.min(page, games.length - 1);
  const game = games[position];
  const saved = new Set(picks.map((p) => p.id));
  const missing = games.flatMap((g, i) =>
    saved.has(fixtureMeta(feed, g)?.id) ? [] : [i],
  );
  const next = missing.find((i) => i > position) ?? missing[0];
  return (
    <>
      <Dropdown
        label={tr("League")}
        value={index}
        onChange={(id) => {
          change(0);
          select(id);
        }}
        options={domestic.map((id) => ({ id, name: competitionNames[id] }))}
      />
      {!feed ? (
        loaded.index === index && loaded.error ? (
          <small>{tr("Fixtures unavailable")}</small>
        ) : (
          <Loading label={tr("Loading fixtures…")} />
        )
      ) : games.length ? (
        <section className="round-pick">
          <Pager page={position} count={games.length} change={change}>
            <b>{date(game.date)}</b>
          </Pager>
          <ScorePick
            key={fixtureMeta(feed, game)?.id}
            feed={feed}
            game={game}
            expanded
            showTeams
          />
          <div className="pick-progress">
            <span aria-live="polite">
              {!missing.length && <Check size={16} />}
              {tr("Picks")} · {games.length - missing.length}/{games.length}
            </span>
            {next != null && next !== position && (
              <Action className="pill" onClick={() => change(next)}>
                {tr("Next unpicked")} <ChevronRight size={15} />
              </Action>
            )}
          </div>
          <small>{tr("Picks lock at kickoff.")}</small>
        </section>
      ) : (
        <small>{tr("No upcoming matches")}</small>
      )}
    </>
  );
}

export default function PredictionHub({ data, primary, close }) {
  const [tab, select] = useState(0);
  return (
    <Sheet title="Season predictions" close={close}>
      <section className="prediction-hub">
        <Tabs
          items={["This round", "My picks", "Reports"]}
          value={tab}
          onChange={select}
        />
        {tab === 0 ? (
          <Round data={data} primary={primary} />
        ) : (
          <History data={data} reports={tab === 2} />
        )}
      </section>
    </Sheet>
  );
}

function History({ data, reports }) {
  const all = usePicks();
  const seasons = [...new Set([current, ...all.map((p) => p.season)])].sort(
    (a, b) => b - a,
  );
  const [year, selectYear] = useState(current);
  return (
    <>
      {seasons.length > 1 && (
        <Dropdown
          label={tr("Season")}
          value={year}
          onChange={selectYear}
          options={seasons.map((id) => ({ id, name: seasonLabel(id) }))}
        />
      )}
      <SeasonHistory
        reports={reports}
        key={year}
        year={year}
        data={data}
        picks={all.filter((p) => p.season === year)}
      />
    </>
  );
}

// A pick made in This round may be from a league outside My Clubs. Resolve
// those schedules too, while always preferring the app's live results.
function usePickFeeds(year, data, competitions) {
  const [loaded, setLoaded] = useState({});
  const required = competitions
    .filter((code) => year !== current || data[codes.indexOf(code)].file)
    .join(",");
  useEffect(() => {
    if (!required) return;
    const request = new AbortController();
    for (const code of required.split(",")) {
      const load =
        year === current
          ? fetchCurrent(codes.indexOf(code))
          : fetch("./archive/" + year + "/" + code + ".json", {
              signal: request.signal,
            })
              .then((r) => {
                if (!r.ok) throw Error("Archive unavailable");
                return r.json();
              })
              .then(unpack);
      load
        .then((feed) => {
          if (!request.signal.aborted && feed.year === year) {
            const entry = prepareCompetition(feed, code);
            setLoaded((old) => ({ ...old, [code]: entry }));
          }
        })
        .catch(() => {
          // Keep picks available offline. Missing results stay unscored.
        });
    }
    return () => request.abort();
  }, [required, year]);

  return (code) => {
    const entry = data[codes.indexOf(code)];
    return year === current && !entry.file ? entry : loaded[code];
  };
}

function Performance({ history }) {
  const stats = pickSummary(history);
  if (stats.accuracy == null) return null;
  return (
    <section className="pick-performance" aria-label={tr("Stats")}>
      <div className="pick-metrics">
        <div>
          <b>{stats.points}</b>
          {tr("Points")}
        </div>
        <div>
          <b>{stats.accuracy}%</b>
          {tr("Outcome accuracy")}
        </div>
        <div>
          <b>{stats.streak}</b>
          {tr("Current streak")}
        </div>
      </div>
      <div className="pick-trend">
        <span>
          {tr("Best streak")} · <b>{stats.best}</b>
        </span>
        <div>
          <span>
            {tr("Pts")} · {tr("Latest first")}
          </span>
          {stats.recent.map((p) => (
            <b
              key={p.id}
              data-points={p.points}
              title={
                p.home + " · " + p.away + " · " + p.points + " " + tr("pts")
              }
            >
              {p.points}
              <span className="sr-only"> {tr("pts")}</span>
            </b>
          ))}
        </div>
      </div>
    </section>
  );
}

function download(picks, year) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", picksCSV(picks)], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "ludos-picks-" + year + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function PickRow({ pick: p, feed, currentSeason }) {
  const editable =
    currentSeason &&
    !predictionLocked(p.game) &&
    fixtureMeta(feed, p.game)?.id === p.id;
  return (
    <div
      className="pick-history"
      role="group"
      aria-label={p.home + " · " + p.away}
    >
      <div>
        <b>
          {p.home} · {p.away}
        </b>
        <small>
          {date(p.date)} · {p.competition}
          {p.confidence && (
            <span>
              {" "}
              · {tr("Confidence")} ·{" "}
              {tr(["", "Low", "Medium", "High"][p.confidence])}
            </span>
          )}
          {p.points != null && (
            <span className="pick-result">
              {tr("Result")} {score(p.game)} · {p.points} {tr("pts")}
            </span>
          )}
        </small>
        {!p.game && <small>{tr("Fixtures unavailable")}</small>}
      </div>
      {editable ? (
        <ScorePick game={p.game} feed={feed} expanded allowRemove />
      ) : (
        <span>
          <span className="sr-only">{tr("Prediction")} </span>
          <Badge>
            {p.pickHome}–{p.pickAway}
          </Badge>
        </span>
      )}
    </div>
  );
}

function SeasonHistory({ year, data, picks, reports }) {
  const competitions = [...new Set(picks.map((p) => p.code))].sort();
  const feedFor = usePickFeeds(year, data, competitions);
  const [page, change] = useState(0);
  const [selected, select] = useState("all");
  const [status, setStatus] = useState("all");
  const code = competitions.includes(selected) ? selected : "all";
  const history = picks
    .filter((p) => reports || code === "all" || code === p.code)
    .map((p) => {
      const game = resolveFixture(feedFor(p.code), p);
      return {
        ...p,
        competition: competitionNames[codes.indexOf(p.code)],
        date: game?.date ?? p.date,
        game,
        points: predictionPoints({ home: p.pickHome, away: p.pickAway }, game),
      };
    })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (reports)
    return (
      <Suspense fallback={<Loading label={tr("Loading…")} />}>
        <PickReports
          history={history}
          feedFor={feedFor}
          renderPick={(p) => <PickRow key={p.id} pick={p} />}
        />
      </Suspense>
    );
  if (!history.length) return <p>{tr("No picks yet")}</p>;
  const filter = (id) =>
    history.filter((p) => id === "all" || (p.points ?? "pending") === id);
  const filtered = filter(status);
  const count = Math.ceil(filtered.length / 4);
  const position = Math.min(page, Math.max(0, count - 1));

  return (
    <>
      {competitions.length > 1 && (
        <Dropdown
          label="Competition"
          options={[
            { id: "all", name: "All competitions" },
            ...competitions.map((id) => ({
              id,
              name: competitionNames[codes.indexOf(id)],
            })),
          ]}
          value={code}
          onChange={(id) => {
            select(id);
            setStatus("all");
            change(0);
          }}
        />
      )}
      <Performance history={history} />
      {(history.length > 1 || status !== "all") && (
        <Dropdown
          label="Result"
          options={[
            ["all", "All picks"],
            ["pending", "Unscored"],
            [3, "Exact score"],
            [1, "Outcome only"],
            [0, "Missed"],
          ].map(([id, name]) => ({
            id,
            name: tr(name) + " · " + filter(id).length,
          }))}
          value={status}
          onChange={(id) => {
            setStatus(id);
            change(0);
          }}
        />
      )}
      {filtered.length ? (
        <>
          {filtered.slice(position * 4, position * 4 + 4).map((p) => (
            <PickRow
              key={p.id}
              pick={p}
              feed={feedFor(p.code)}
              currentSeason={year === current}
            />
          ))}
          {count > 1 && <Pager page={position} count={count} change={change} />}
          <div className="pick-exports">
            <Share
              key={code + status}
              label={tr("Share predictions")}
              className="pill"
              message={filtered
                .map(
                  (p) =>
                    p.home +
                    " " +
                    p.pickHome +
                    " – " +
                    p.pickAway +
                    " " +
                    p.away,
                )
                .join("\n")}
            />
            <Action className="pill" onClick={() => download(filtered, year)}>
              <Download size={16} />
              {tr("Download CSV")}
            </Action>
          </div>
        </>
      ) : (
        <>
          <p role="status">{tr("No matching picks.")}</p>
          <Action className="pill" onClick={() => setStatus("all")}>
            {tr("Clear filters")}
          </Action>
        </>
      )}
    </>
  );
}
