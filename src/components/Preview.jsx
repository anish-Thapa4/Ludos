import { useContext } from "react";
import { Badge } from "@anish-thapa4/forma";
import { ClubCrest } from "./ClubCrest.jsx";
import { MatchContext } from "./MatchStatus.jsx";
import { codes, competitionNames } from "../data/competitions.mjs";
import { tr } from "../utils/i18n.js";

function record(team, feed, kickoff) {
  const row = feed.table?.find((t) => t.id === team.id);
  const games = feed.file
    ? []
    : feed.games.filter(
        (g) =>
          g.done &&
          g.date < kickoff &&
          g.teams.some((t) => t.id === team.id) &&
          g.teams.every((t) => t.score != null && /^\d+$/.test(t.score)),
      );
  const goals = (g) => Number(g.teams.find((t) => t.id === team.id).score);
  const outcome = (g) =>
    Math.sign(goals(g) - Number(g.teams.find((t) => t.id !== team.id).score));
  function split(i) {
    const subset = games.filter((g) => g.teams[i].id === team.id);
    if (subset.length)
      return [1, 0, -1].map(
        (r) => subset.filter((g) => outcome(g) === r).length,
      );
  }
  return {
    position: row?.stats[0],
    points: row?.stats[8],
    form: games.length
      ? games.slice(-5).map((g) => ["L", "D", "W"][outcome(g) + 1])
      : row?.form?.slice(-5),
    home: split(0),
    away: split(1),
    rate: games.length
      ? (games.reduce((sum, g) => sum + goals(g), 0) / games.length).toFixed(2)
      : undefined,
  };
}

function Form({ results }) {
  return (
    <span className="recent-results">
      {results?.map((r, i) => (
        <i key={i} className={r}>
          {tr(r)}
        </i>
      ))}
    </span>
  );
}
function Record({ counts }) {
  return (
    <span className="preview-record">
      {counts?.map((n, i) => (
        <b key={i}>
          <i className={["W", "D", "L"][i]} />
          {n}
        </b>
      ))}
    </span>
  );
}
export function Preview({ game, code }) {
  const { data } = useContext(MatchContext);
  const index = codes.indexOf(code);
  const sides = game.teams.map((t) => record(t, data[index], game.date));
  const available = (field) =>
    sides.some((s) => s[field] != null && s[field] !== "");
  if (
    !available("position") &&
    !available("rate") &&
    !sides.some((s) => s.form?.length)
  )
    return null;
  return (
    <section className="game-panel preview-stats">
      <div className="preview-heading">
        <h3>{tr("Match preview")}</h3>
        <Badge>{competitionNames[index]}</Badge>
      </div>
      <div className="preview-clubs">
        {game.teams.map((team, i) => {
          const s = sides[i];
          return (
            <div key={team.id}>
              <ClubCrest team={team} size={24} />
              <b>{team.name}</b>
              {s.position != null && s.position !== "" && (
                <strong>
                  <span className="sr-only">{tr("Position")}</span>#{s.position}
                </strong>
              )}
              {s.points != null && s.points !== "" && (
                <small>
                  {s.points} {tr("pts")}
                </small>
              )}
            </div>
          );
        })}
      </div>
      {sides.some((s) => s.form?.length) && (
        <div className="preview-row">
          <Form results={sides[0].form} />
          <span>{tr("Last five")}</span>
          <Form results={sides[1].form} />
        </div>
      )}
      {available("rate") && (
        <div className="preview-row">
          <b>{sides[0].rate}</b>
          <span>{tr("Goals per game")}</span>
          <b>{sides[1].rate}</b>
        </div>
      )}
      {(available("home") || available("away")) && (
        <div className="record-section">
          <small>{tr("Wins · Draws · Losses")}</small>
          {["home", "away"].map(
            (field, i) =>
              available(field) && (
                <div className="preview-row" key={field}>
                  <Record counts={sides[0][field]} />
                  <span>{tr(i ? "Away" : "At home")}</span>
                  <Record counts={sides[1][field]} />
                </div>
              ),
          )}
        </div>
      )}
    </section>
  );
}
