import { ClubCrest } from "./ClubCrest.jsx";
import { tr } from "../utils/i18n.js";
import "../styles/HeadToHead.css";
import { current, useArchive, yearsFor } from "../data/season.js";
import { competitionNames } from "../data/competitions.mjs";
import { date } from "../utils/football.js";
import { involves, score } from "../utils/matchday.mjs";

/**
 * Displays archived head-to-head results between two clubs when both share a loaded competition feed.
 * @param props
 */
export function HeadToHead({ data, teams, index, exclude }) {
  const [a, b] = teams;
  const meeting = (g) => involves(g, a.id) && involves(g, b.id);
  const id = index ?? data.findIndex((feed) => feed.games.some(meeting));
  if (id < 0 || data[id].file) return null;
  const years = yearsFor(id).filter((y) => y !== current);
  return <History {...{ data, teams, id, years, meeting, exclude }} />;
}
/**
 * Fetches up to five prior archived seasons for a competition and aggregates W/D/L plus the most recent meeting.
 * @param props
 */
function History({ data, teams, id, years, meeting, exclude }) {
  const archives = [
    useArchive(id, years[0] ?? current),
    useArchive(id, years[1] ?? current),
    useArchive(id, years[2] ?? current),
    useArchive(id, years[3] ?? current),
    useArchive(id, years[4] ?? current),
  ].slice(0, years.length);
  if (archives.some((a) => !a.feed)) return null;
  const games = [data[id], ...archives.map((a) => a.feed)]
    .flatMap((feed) => feed.games)
    .filter(
      (g) =>
        g.done &&
        meeting(g) &&
        !(exclude && g.date === exclude.date && meeting(exclude)),
    )
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const last = games[0];
  if (!last) return null;
  const [a, b] = teams;
  const wins = (team) =>
    games.filter(
      (g) =>
        Number(g.teams.find((t) => t.id === team.id).score) >
        Number(g.teams.find((t) => t.id !== team.id).score),
    ).length;
  const left = wins(a),
    right = wins(b);
  return (
    <section className="meeting-history">
      <h3>{tr("Head to head")}</h3>
      <small>
        {competitionNames[id]} · {games.length}{" "}
        {games.length === 1 ? tr("match") : tr("matches")}
      </small>
      <div className="meeting-totals">
        <div>
          <ClubCrest team={a} size={22} />
          <b>{left}</b>
          <span>
            {a.name} {tr("wins")}
          </span>
        </div>
        <div>
          <b>{games.length - left - right}</b>
          <span>{tr("Draws")}</span>
        </div>
        <div>
          <ClubCrest team={b} size={22} />
          <b>{right}</b>
          <span>
            {b.name} {tr("wins")}
          </span>
        </div>
      </div>
      <small>
        {tr("Last meeting")} ·{" "}
        {date(last.date, { day: "numeric", month: "short", year: "numeric" })}
      </small>
      <div className="last-meeting">
        <span>{last.teams[0].name}</span>
        <b>{score(last)}</b>
        <span>{last.teams[1].name}</span>
      </div>
    </section>
  );
}
