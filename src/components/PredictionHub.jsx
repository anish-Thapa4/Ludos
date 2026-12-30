import { useEffect, useState } from "react";
import { Sheet } from "./Sheet.jsx";
import { Tabs } from "./Tabs.jsx";
import { Loading, Action, Badge } from "@anish-thapa4/forma";
import { ChevronLeft, ChevronRight, Target } from "lucide-react";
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
  predictionLocked,
  predictionPoints,
  resolveFixture,
} from "../utils/season/predictions.mjs";
import { score } from "../utils/matchday.mjs";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import { Dropdown } from "./Dropdown.jsx";
import { Share } from "./Season.jsx";
import ScorePick, { usePicks } from "./ScorePick.jsx";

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
            key={game.eventId}
            feed={feed}
            game={game}
            expanded
            showTeams
          />
          <small>{tr("Picks lock at kickoff.")}</small>
        </section>
      ) : (
        <small>{tr("No upcoming matches")}</small>
      )}
    </>
  );
}

export default function PredictionHub({ data, primary }) {
  const [open, setOpen] = useState(false);
  const [tab, select] = useState(0);
  return (
    <>
      <Action
        className="prediction-launch"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Target size={19} />
        <span>{tr("Season predictions")}</span>
        <ChevronRight size={16} />
      </Action>
      {open && (
        <Sheet title="Season predictions" close={() => setOpen(false)}>
          <section className="prediction-hub">
            <Tabs
              items={["This round", "My picks"]}
              value={tab}
              onChange={select}
            />
            {tab === 0 ? (
              <Round data={data} primary={primary} />
            ) : (
              <History data={data} />
            )}
          </section>
        </Sheet>
      )}
    </>
  );
}
function History({ data }) {
  const all = usePicks();
  const seasons = [...new Set([current, ...all.map((p) => p.season)])].sort(
    (a, b) => b - a,
  );
  const [year, selectYear] = useState(current);
  const [archives, setArchives] = useState({});
  const picks = all.filter((p) => p.season === year);
  const required = [...new Set(picks.map((p) => p.code))].join(",");
  useEffect(() => {
    if (year === current || !required) return;
    const request = new AbortController();
    for (const code of required.split(",")) {
      fetch("./archive/" + year + "/" + code + ".json", {
        signal: request.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!request.signal.aborted && json?.year === year)
            setArchives((old) => ({
              ...old,
              [year + code]: { ...unpack(json), code },
            }));
        })
        .catch(() => {
          /* Picks remain visible offline. */
        });
    }
    return () => request.abort();
  }, [required, year]);
  const [page, change] = useState(0);
  const history = picks
    .map((p) => {
      const g = resolveFixture(
        year === current
          ? data[codes.indexOf(p.code)]
          : archives[year + p.code],
        p,
      );
      return {
        ...p,
        date: g?.date ?? p.date,
        game: g,
        points: predictionPoints({ home: p.pickHome, away: p.pickAway }, g),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  const settled = history.filter((p) => p.points !== null);
  const hits = settled.filter((p) => p.points > 0).length;
  const miss = settled.findIndex((p) => p.points === 0);
  const count = Math.ceil(history.length / 4);
  const position = Math.min(page, Math.max(0, count - 1));
  return (
    <>
      {seasons.length > 1 && (
        <Dropdown
          label={tr("Season")}
          value={year}
          onChange={(value) => {
            change(0);
            selectYear(value);
          }}
          options={seasons.map((id) => ({ id, name: seasonLabel(id) }))}
        />
      )}
      {settled.length > 0 && (
        <div className="pick-metrics">
          <div>
            <b>{settled.reduce((n, p) => n + p.points, 0)}</b>
            {tr("Points")}
          </div>
          <div>
            <b>{Math.round((100 * hits) / settled.length)}%</b>
            {tr("Outcome accuracy")}
          </div>
          <div>
            <b>{miss < 0 ? settled.length : miss}</b>
            {tr("Current streak")}
          </div>
        </div>
      )}
      {history.length ? (
        <>
          {history.slice(position * 4, position * 4 + 4).map((p) => (
            <div className="pick-history" key={p.id}>
              <div>
                <b>
                  {p.home} · {p.away}
                </b>
                <small>
                  {date(p.date)}
                  {p.points != null &&
                    " · " +
                      tr("Result") +
                      " " +
                      score(p.game) +
                      " · " +
                      p.points +
                      " " +
                      tr("pts")}
                </small>
              </div>
              <span aria-label={tr("Prediction")}>
                <Badge>
                  {p.pickHome}–{p.pickAway}
                </Badge>
              </span>
            </div>
          ))}
          {count > 1 && <Pager page={position} count={count} change={change} />}
          <Share
            label={tr("Share predictions")}
            className="pill"
            message={picks
              .map(
                (p) =>
                  p.home + " " + p.pickHome + " – " + p.pickAway + " " + p.away,
              )
              .join("\n")}
          />
        </>
      ) : (
        <p>{tr("No picks yet")}</p>
      )}
    </>
  );
}
