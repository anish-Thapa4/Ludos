import { matchLabel, scored } from "../utils/matchday.mjs";
import { useMatchOptions } from "./Reminder.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { date } from "../utils/football.js";
import { Check } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

/**
 * Renders a single knockout tie card with teams, scores, winner mark, or a TBD placeholder before the draw.
 * @param props
 */
export function CupTie({ match }) {
  const { hour12 } = useMatchOptions();
  return (
    <div ref={revealOnEntry} className="card tie">
      {match ? (
        <>
          <small>
            <time dateTime={match.date}>
              {date(match.date, {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </time>
          </small>{" "}
          {match.teams.map((team) => (
            <div
              key={team.id}
              className={
                "flex items-center gap-3 " +
                (match.done && !team.win ? "muted" : "")
              }
            >
              <ClubCrest team={team} size={22} />
              <span className="grow">{team.name}</span>
              {team.win && <Check size={15} />}
              {scored(match) && (
                <b>
                  {team.score}
                  {!match.note && team.pens != null
                    ? " (" + team.pens + ")"
                    : ""}
                </b>
              )}
            </div>
          ))}
          <small data-state={match.state}>{matchLabel(match, hour12)}</small>
          {match.note && <small>{match.note}</small>}
        </>
      ) : (
        <>
          TBD
          <br />
          TBD
        </>
      )}
    </div>
  );
}
