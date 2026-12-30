import { useContext } from "react";
import { Badge, Loading } from "@anish-thapa4/forma";
import { MatchContext } from "./MatchStatus.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { tr } from "../utils/i18n.js";
import "../styles/HeadToHead.css";
import { current, useArchive, yearsFor } from "../data/season.js";
import { competitionNames } from "../data/competitions.mjs";
import { date } from "../utils/football.js";
import { involves, score } from "../utils/matchday.mjs";
import { completed, recordFor } from "../utils/season/matchStats.mjs";

export function HeadToHead({ teams, index, exclude }) {
  const { data } = useContext(MatchContext);
  const id =
    index ??
    data.findIndex((feed) =>
      feed.games.some((g) => teams.every((team) => involves(g, team.id))),
    );
  if (id < 0) return null;
  const kickoff = exclude && new Date(exclude.date);
  const season = kickoff
    ? kickoff.getUTCFullYear() - Number(kickoff.getUTCMonth() < 6)
    : current;
  const years = yearsFor(id).filter((y) => y !== current && y <= season);
  return <History {...{ teams, id, years, exclude }} feed={data[id]} />;
}

function History({ feed, teams, id, years, exclude }) {
  const archives = [
    useArchive(id, years[0] ?? current),
    useArchive(id, years[1] ?? current),
    useArchive(id, years[2] ?? current),
    useArchive(id, years[3] ?? current),
    useArchive(id, years[4] ?? current),
  ].slice(0, years.length);
  if (archives.some((a) => !a.feed && !a.error))
    return <Loading label={tr("Loading matches…")} />;
  const available = [
    ...(feed.file ? [] : [feed]),
    ...archives.map((a) => a.feed).filter(Boolean),
  ];
  const games = completed(
    available.flatMap((f) => f.games),
    teams.map((t) => t.id),
    exclude?.date,
  ).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (!games.length)
    return exclude ? (
      <small>{tr("No previous meetings available")}</small>
    ) : null;
  const [home, away] = teams.map((t) => recordFor(games, t.id));
  const draws = games.length - home.wins - away.wins;
  const counts = [home.wins, draws, away.wins];
  const first = new Date(games.at(-1).date).getFullYear();
  const last = new Date(games[0].date).getFullYear();
  return (
    <div className="meeting-history">
      <section className="meeting-card">
        <div className="meeting-heading">
          <h3>{tr("Head to head")}</h3>
          <Badge>{competitionNames[id]}</Badge>
        </div>
        <small>
          {games.length} {tr(games.length === 1 ? "match" : "matches")} ·{" "}
          {first === last ? last : first + "–" + last}
        </small>
        <div className="meeting-totals">
          {counts.map((n, i) => {
            const team = i === 1 ? null : teams[i / 2];
            return (
              <div key={i}>
                {team && <ClubCrest team={team} size={23} />}
                <b>{n}</b>
                <span>{team ? team.name + " " + tr("wins") : tr("Draws")}</span>
              </div>
            );
          })}
        </div>
        <div className="result-bar" aria-hidden="true">
          {counts.map((n, i) => (
            <i key={i} style={{ flex: n }} />
          ))}
        </div>
        {[
          ["Goals", "goals"],
          ["Goals per game", "rate"],
          ["Clean sheets", "clean"],
        ].map(([label, key]) => (
          <div className="meeting-row" key={key}>
            <b>{home[key]}</b>
            <span>{tr(label)}</span>
            <b>{away[key]}</b>
          </div>
        ))}
      </section>
      <section className="meeting-card">
        <h3>{tr(exclude ? "Recent meetings" : "Last meeting")}</h3>
        {games.slice(0, exclude ? 5 : 1).map((g) => (
          <div className="meeting-score" key={g.eventId ?? g.date}>
            <time dateTime={g.date}>
              {date(g.date, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </time>
            <div className="meeting-row">
              <span>{g.teams[0].name}</span>
              <b>
                {score(g)}
                {g.teams.every((t) => t.pens != null) && (
                  <small> ({g.teams.map((t) => t.pens).join("–")})</small>
                )}
              </b>
              <span>{g.teams[1].name}</span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
