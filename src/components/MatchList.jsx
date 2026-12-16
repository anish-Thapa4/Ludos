import { revealOnEntry } from "../utils/motion.js";
import React from "react";
import { date, time } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

// Filters the selected competition’s games into results or upcoming fixtures.
export function MatchList({ games, future }) {
  let list = games.filter((g) => g.done !== future);
  if (!future) list.reverse();
  return (
    <section>
      <h3 className="desktop">{future ? "Fixtures" : "Results"}</h3>
      <div className="card">
        {list.length === 0 && <p>No matches available yet.</p>}
        {list.map((match, i) => (
          <div ref={revealOnEntry} className="match" key={i}>
            <div className="flex items-center gap-2">
              {match.teams.map((team, j) => (
                <React.Fragment key={j}>
                  {j === 1 && (
                    <b className="score on">
                      {future
                        ? time(match.date)
                        : match.teams.map((x) => x.score).join(":")}
                    </b>
                  )}
                  <div
                    className={
                      "side " +
                      (team.win ? "font-bold" : match.done ? "muted" : "")
                    }
                  >
                    <span className="truncate">{team.name}</span>
                    <ClubCrest team={team} />
                  </div>
                </React.Fragment>
              ))}
            </div>
            <small>{date(match.date)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
