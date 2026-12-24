// Keep nested reminder and prediction actions independent of the match opener.
import { Badge } from "@anish-thapa4/forma";
import { revealOnEntry } from "../utils/motion.js";
import { Reminder } from "./Reminder.jsx";
import {
  matchLabel,
  kickoff,
  score,
  scored,
  updating,
} from "../utils/matchday.mjs";
import { ClubCrest } from "./ClubCrest.jsx";

/**
 * Renders one fixture or result row while keeping nested reminder and prediction controls independent of the row's click handler.
 * @param props
 */
export function MatchRow({
  match,
  onGame,
  competition,
  future,
  hour12,
  renderActions,
}) {
  return (
    <div
      ref={revealOnEntry}
      className="match"
      onClick={
        onGame
          ? (e) => {
              if (!e.target.closest("button,a,form,input,select,label"))
                onGame(match);
            }
          : undefined
      }
    >
      {match.competition && <small className="mb-3">{match.competition}</small>}
      <div
        className="scoreline"
        role={onGame ? "button" : undefined}
        tabIndex={onGame ? 0 : undefined}
        style={onGame ? { cursor: "pointer" } : undefined}
        onKeyDown={
          onGame
            ? (e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  onGame(match);
                }
              }
            : undefined
        }
      >
        {match.teams.map((team) => (
          <div
            key={team.id}
            className={
              "side " + (team.win ? "font-bold" : match.done ? "muted" : "")
            }
          >
            <ClubCrest team={team} size={25} />
            <span>{team.name}</span>
          </div>
        ))}
        <b className="score">
          <Badge>{scored(match) ? score(match) : kickoff(match, hour12)}</Badge>
        </b>
      </div>
      {(scored(match) || updating(match)) && (
        <small data-state={match.state}>
          {scored(match) ? matchLabel(match, hour12) : "Score updating…"}
        </small>
      )}
      {renderActions?.(match)}
      {match.note && <small>{match.note}</small>}
      {future && (
        <Reminder game={match} competition={match.competition || competition} />
      )}
    </div>
  );
}
