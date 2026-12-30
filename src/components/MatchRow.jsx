import {
  useUnavailable,
  TeamLink,
  MatchStatus,
  RetryScore,
} from "./MatchStatus.jsx";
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
  const reminder = future && (
    <Reminder game={match} competition={match.competition || competition} />
  );
  const unavailable = useUnavailable(match, competition);
  return (
    <div
      ref={revealOnEntry}
      className="match"
      onClick={
        onGame
          ? (e) => {
              if (!e.target.closest("button,a,form,input,select,label,dialog"))
                onGame(match);
            }
          : undefined
      }
    >
      {match.competition && <small className="mb-3">{match.competition}</small>}
      <div className="scoreline">
        {match.teams.map((team) => (
          <TeamLink
            team={team}
            key={team.id}
            className={
              "side " + (team.win ? "font-bold" : match.done ? "muted" : "")
            }
          >
            <ClubCrest team={team} size={25} />
            <span>{team.name}</span>
          </TeamLink>
        ))}
        <button
          className="score min-h-11"
          aria-haspopup="dialog"
          onClick={() => onGame?.(match)}
        >
          <span className="sr-only">
            {match.teams.map((t) => t.name).join(" vs ")} · Match details{" "}
          </span>
          <Badge>{scored(match) ? score(match) : kickoff(match, hour12)}</Badge>
        </button>
      </div>
      {(scored(match) || updating(match)) && (
        <small data-state={unavailable ? "offline" : match.state}>
          <MatchStatus game={match} competition={competition}>
            {scored(match) ? matchLabel(match, hour12) : "Score updating…"}
          </MatchStatus>
          <RetryScore game={match} competition={competition} />
        </small>
      )}
      {renderActions?.(match, reminder) ?? reminder}
      {match.note && <small>{match.note}</small>}
    </div>
  );
}
