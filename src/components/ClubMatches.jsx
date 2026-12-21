import { Badge, Segments } from "@anish-thapa4/forma";
import { useState } from "react";
import { pending, matchLabel, score } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

// The competition feed and the merged club schedule are both oldest first.
export function ClubMatches({
  team,
  games = team.matches,
  hour12,
  compact = false,
}) {
  const now = Date.now();
  const next = games.filter((game) => pending(game, now)).slice(0, 5);
  const recent = games
    .filter((game) => game.done)
    .slice(-5)
    .reverse();
  const [tab, setTab] = useState("Next fixtures");
  const single = team.archived || (!next.length && recent.length > 0);
  return (
    <div
      className={
        "club-matches text-xs " +
        (compact ? "match-summary" : "mt-4 border-t border-line pt-3")
      }
      data-view={single ? "Recent results" : tab}
    >
      {compact && !single && (
        <div className="mobile">
          <Segments
            label="Club matches"
            values={["Next fixtures", "Recent results"]}
            value={tab}
            onChange={setTab}
          />
        </div>
      )}
      {!(compact && single) && (
        <MatchGroup team={team} games={next} hour12={hour12} upcoming />
      )}
      <MatchGroup team={team} games={recent} />
    </div>
  );
}

function MatchGroup({ team, games, hour12, upcoming }) {
  const title = upcoming ? "Next fixtures" : "Recent results";
  return (
    <section
      className={upcoming ? "next-games" : "recent-games"}
      aria-label={title}
    >
      <div className="flex justify-between gap-2 font-semibold">
        {title}
        <span className="text-muted">
          {upcoming ? "Local time" : "Club score first"}
        </span>
      </div>
      {!games.length && (
        <small>
          {upcoming
            ? "No upcoming fixtures scheduled."
            : "No completed matches yet."}
        </small>
      )}
      <div className="match-cards" role="group" aria-label={title} tabIndex={0}>
        {games.map((game) => {
          const { teams, date: at, competition } = game;
          const home = teams[0].id === team.id;
          const [club, other] = home ? teams : [teams[1], teams[0]];
          const result = club.win ? "W" : other.win ? "L" : "D";
          return (
            <div key={at + other.id + competition} className="club-game">
              <time dateTime={at} className="text-muted">
                {date(at, { month: "short", day: "numeric" })}
              </time>
              <div className="opponent">
                <ClubCrest team={other} size={21} />
                <span className="min-w-0">
                  <span>{other.name}</span>{" "}
                  <span
                    className="venue text-muted"
                    title={home ? "Home" : "Away"}
                  >
                    ({home ? "H" : "A"})
                  </span>
                </span>
              </div>
              {competition && <small>{competition}</small>}
              <div className="game-value">
                {upcoming ? (
                  <b className="tabular-nums" data-state={game.state}>
                    {game.state === "live" &&
                      score(game, [club, other]) + " · "}
                    {matchLabel(game, hour12)}
                  </b>
                ) : (
                  <>
                    <b className="whitespace-nowrap tabular-nums">
                      {club.score} – {other.score}{" "}
                      <span className="text-xs text-muted">
                        {matchLabel(game)}
                      </span>
                      {club.pens != null && (
                        <small>
                          {club.pens}–{other.pens} pens
                        </small>
                      )}
                    </b>
                    <span
                      className={
                        result +
                        " rounded-full text-center text-white font-bold size-5 shrink-0 leading-5"
                      }
                    >
                      <Badge>{result}</Badge>
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
