import { useEffect, useState } from "react";
import { ClubCrest } from "./ClubCrest.jsx";
import { date } from "../utils/football.js";
import { matchLabel, scored } from "../utils/matchday.mjs";
import { summaryUrl } from "../data/provider.mjs";
import { leagues, codes } from "../data/competitions.mjs";
import { fixtureKey, matchDetails } from "../data/matchDetails.mjs";
import { ChevronDown,ChevronUp } from "lucide-react";
import "../styles/GameDetails.css";
import { Badge, Button } from "@anish-thapa4/forma";

const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
export function GameDetails({ game, code, hour12 }) {
  const [summary, setSummary] = useState();
  const [saved, setSaved] = useState();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      let record;
      if (game.done && leagues.includes(codes.indexOf(code))) {
        const kickoff = new Date(game.date);
        const season =
          kickoff.getUTCFullYear() - Number(kickoff.getUTCMonth() < 6);
        try {
          const response = await fetch(
            "./matches/" + season + "/" + code + ".json",
            { signal },
          );
          if (response.ok) record = (await response.json())[fixtureKey(game)];
        } catch {
          // An older installation may not have saved match details.
        }
        if (signal.aborted) return;
        setSaved(record);
      }
      const id = game.eventId ?? record?.eventId;
      if (!id) return null;
      const response = await fetch(summaryUrl(code, id), {
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      });
      return response.ok ? response.json() : null;
    }
    load()
      .then((data) => {
        if (!signal.aborted) setSummary(data);
      })
      .catch(() => {
        if (!signal.aborted) setSummary(null);
      });
    return () => controller.abort();
  }, [code, game]);
  const remote =
    summary && matchDetails(summary.keyEvents, summary.boxscore?.teams);
  const details =
    saved || remote
      ? {
          goals: saved?.goals ?? remote?.goals,
          cards: saved?.cards ?? remote?.cards,
          stats: Object.fromEntries(
            game.teams.map((t) => [
              t.id,
              { ...saved?.stats[t.id], ...remote?.stats[t.id] },
            ]),
          ),
        }
      : summary;
  const venue =
    game.venue || saved?.venue || summary?.gameInfo?.venue?.fullName;
  return (
    <>
      <div className="game-details">
        <small className="game-date">
          {date(game.date, { month: "short", day: "numeric", year: "numeric" })}{" "}
          <b>{matchLabel(game, hour12)}</b>
        </small>
        <div className="game-teams">
          <ClubCrest team={game.teams[0]} size={38} />
          <strong>
            {scored(game)
              ? game.teams.map((t) => t.score ?? "–").join(" – ")
              : "vs"}
          </strong>
          <ClubCrest team={game.teams[1]} size={38} />
          <b>{game.teams[0].name}</b>
          <b>{game.teams[1].name}</b>
        </div>
        {venue && <small>{venue}</small>}
        {game.note && <p>{game.note}</p>}

        {!scored(game) ? (
          <p>Stats will appear once play begins.</p>
        ) : details === undefined ? (
          <p role="status">Loading match stats…</p>
        ) : (
          <GameStats game={game} details={details} />
        )}
      </div>
      {summary && <Extras summary={summary} />}
    </>
  );
}

function Extras({ summary }) {
  const teams = list(summary.rosters).filter((t) => list(t.roster).length);
  if (!teams.length) return null;
  return (
    <section className="squad-list space-y-1">
      <h3 className="my-1 text-center rounded p-1 bg-(var(--tint))">Lineups</h3>
      {teams.map((t) => {
        const [detail, setDetail] = useState(false);
        return (
          <div className="game-panel my-1" key={t.team.id}>
              <Button onClick={() => setDetail(!detail)}>
              {detail ? <ChevronUp size={15} /> : <ChevronDown size={15} />}  
                <span>{t.team.displayName || t.team.name}</span>
              </Button>
            {[true, false].map((start) => {
              const players = list(t.roster).filter(
                (p) => !!p.starter === start && p.athlete?.displayName,
              );
              return (
                detail &&
                players.length > 0 && (
                  <div key={String(start)} className="">
                    <h4 className="mx-auto my-1 p-0! text-center">{start ? "Starting lineup" : "Substitutes"}</h4>
                    {players.map((p) => (
                      <div className="squad-player" key={p.athlete.id}>
                        <b>{p.jersey || p.athlete.jersey}</b>
                        <span>{p.athlete.displayName}</span>
                        <Badge className="text-center">{p.position?.abbreviation}</Badge>
                      </div>
                    ))}
                  </div>
                )
              );
            })}
          </div>
        );
      })}
    </section>
  );
}

function Timeline({ game, details }) {
  const events = [...(details?.goals ?? []), ...(details?.cards ?? [])];
  if (!events.length) return null;
  function time(event) {
    const [minute, added = 0] = event.minute?.match(/\d+/g) ?? [0];
    return Number(minute) * 100 + Number(added);
  }
  const [showTimeline, setShowTimeline] = useState(false);
  return (
    <div className="game-panel">
      <Button onClick={() => setShowTimeline(!showTimeline)}>
        {showTimeline ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        <span>Match timeline</span>
      </Button>
      <ol>
        {showTimeline && events
          .sort((a, b) => time(a) - time(b))
          .map((event, i) => {
            const team = game.teams.find((t) => t.id === event.team);
            const card = event.kind?.endsWith("card");
            return (
              <li key={i}>
                <b>{event.minute}</b>
                {team && <ClubCrest team={team} size={18} />}
                <span>{event.name || team?.name}</span>
                <Badge data-event={event.kind}>
                  {card
                    ? event.kind
                    : event.kind === "OG"
                      ? "Own goal"
                      : event.kind === "pen"
                        ? "Penalty"
                        : "Goal"}
                </Badge>
              </li>
            );
          })}
      </ol>
    </div>
  );
}

const stats = [
  ["possessionPct", "Possession"],
  ["totalShots", "Shots"],
  ["shotsOnTarget", "On target"],
  ["wonCorners", "Corners"],
  ["foulsCommitted", "Fouls"],
  ["saves", "Saves"],
  ["offsides", "Offsides"],
  ["yellowCards", "Yellow cards"],
];

function GameStats({ game, details }) {
  const rows = stats.filter(([key]) =>
    game.teams.every((t) => details?.stats[t.id]?.[key] != null),
  );
  return (
    <>
      {details?.goals?.length ? (
        <section className="scorer-list">
          <h3 className="text-center!">Goalscorers</h3>
          {game.teams.map((t) => {
            const goals = details.goals.filter((g) => g.team === t.id);
            return Object.entries(
              Object.groupBy(goals, (g) => g.name || "Unknown scorer"),
            ).map(([name, items]) => (
              <div className="scorer" key={t.id + name}>
                <ClubCrest team={t} size={17} />
                <span>{name}</span>
                <b>
                  {items
                    .map((g) => [g.minute, g.kind].filter(Boolean).join(" "))
                    .join(", ")}
                </b>
              </div>
            ));
          })}
        </section>
      ) : (
        <small>
          {game.teams.every((t) => Number(t.score) === 0)
            ? "No goals"
            : "Scorers unavailable"}
        </small>
      )}
      {rows.length ? (
        <section className="stat-comparison">
          <h3>Match stats</h3>
          <div className="stat-clubs">
            {game.teams.map((t) => (
              <ClubCrest key={t.id} team={t} size={20} />
            ))}
          </div>
          {rows.map(([key, label]) => {
            const values = game.teams.map((t) =>
              String(details.stats[t.id][key]).replace(/%$/, ""),
            );
            const [left, right] = values.map(Number);
            const suffix = key === "possessionPct" ? "%" : "";
            return (
              <div key={key} className="stat-row">
                <b aria-label={game.teams[0].name + " " + values[0] + suffix}>
                  {values[0]}
                  {suffix}
                </b>
                <span>{label}</span>
                <b aria-label={game.teams[1].name + " " + values[1] + suffix}>
                  {values[1]}
                  {suffix}
                </b>
                <div className="stat-track" aria-hidden="true">
                  {left + right > 0 && (
                    <>
                      <i style={{ flex: left }} />
                      <i style={{ flex: right }} />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <small>Match stats unavailable</small>
      )}
      <Timeline game={game} details={details} />
    </>
  );
}
