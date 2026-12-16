import { revealOnEntry } from "../utils/motion.js";
import { Reminder } from "./Reminder.jsx";
import React from "react";
import { date, time } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

// Filters the selected competition’s games into results or upcoming fixtures.
export function MatchList({ hour12, games, future, competition }) {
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
                    <b
                      className={
                        "score on" + (future && hour12 ? " am-pm" : "")
                      }
                    >
                      {future
                        ? time(match.date, hour12)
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
            {future && <Reminder game={match} competition={competition} />}
          </div>
        ))}
      </div>
    </section>
  );
}
