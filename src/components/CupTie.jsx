import { date } from "../utils/football.js";
import { Check } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

// Shows the two teams, score and winner for a fixture, or a pending draw.
export function CupTie({ match }) {
  return (
    <div className="card tie">
      {match ? (
        <>
          <small>
            {date(match.date)}{" "}
            {match.teams.some((team) => team.id === "132") && (
              <span className="badge">Bayern</span>
            )}
          </small>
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
              {match.done && (
                <b>
                  {team.score}
                  {!match.note && team.pens != null
                    ? " (" + team.pens + ")"
                    : ""}
                </b>
              )}
            </div>
          ))}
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
