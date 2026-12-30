import { useEffect, useState } from "react";
import { Loading } from "@anish-thapa4/forma";
import { Target } from "lucide-react";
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

function Round({ data, primary }) {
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
  return (
    <>
      <Dropdown
        label={tr("League")}
        value={index}
        onChange={select}
        options={domestic.map((id) => ({ id, name: competitionNames[id] }))}
      />
      {!feed ? (
        loaded.index === index && loaded.error ? (
          <small>{tr("Fixtures unavailable")}</small>
        ) : (
          <Loading label={tr("Loading fixtures…")} />
        )
      ) : games.length ? (
        games.map((game) => (
          <section className="round-pick" key={game.eventId}>
            <small>{date(game.date)}</small>
            <b>{game.teams.map((t) => t.name).join(" · ")}</b>
            <ScorePick feed={feed} game={game} expanded />
          </section>
        ))
      ) : (
        <small>{tr("No upcoming matches")}</small>
      )}
    </>
  );
}

export default function PredictionHub({ data, primary }) {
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
  const [show, expand] = useState(false);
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
  return (
    <section className="card p-4 prediction-hub">
      <h2 className="flex items-center gap-2">
        <Target size={20} />
        {tr("Season predictions")}
      </h2>
      {seasons.length > 1 && (
        <Dropdown
          label={tr("Season")}
          value={year}
          onChange={selectYear}
          options={seasons.map((id) => ({ id, name: seasonLabel(id) }))}
        />
      )}
      {settled.length > 0 && (
        <p>
          {settled.reduce((n, p) => n + p.points, 0)} {tr("pts")} ·{" "}
          {tr("Current streak")} {miss < 0 ? settled.length : miss}
          <br />
          {tr("Outcome accuracy")} {Math.round((100 * hits) / settled.length)}%
          ({hits}/{settled.length})
        </p>
      )}
      <small>{tr("Picks lock at kickoff.")}</small>
      {history.length > 0 && (
        <details>
          <summary>
            {tr("My picks")} ({history.length})
          </summary>
          {history.map((p) => (
            <div className="pick-history" key={p.id}>
              <b>
                {p.home} · {p.away}
              </b>
              <small>
                {date(p.date)} · {tr("Prediction")} {p.pickHome}–{p.pickAway}
              </small>
              {p.points != null && (
                <span>
                  {tr("Result")} {score(p.game)} · {p.points} {tr("pts")}
                </span>
              )}
            </div>
          ))}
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
        </details>
      )}
      {year === current && (
        <details onToggle={(e) => expand(e.currentTarget.open)}>
          <summary>{tr("This round")}</summary>
          {show && <Round data={data} primary={primary} />}
        </details>
      )}
    </section>
  );
}
