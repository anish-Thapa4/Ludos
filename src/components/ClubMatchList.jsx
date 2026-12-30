import { completed, recordFor } from "../utils/season/matchStats.mjs";
import { MatchStatus } from "./MatchStatus.jsx";
import "../styles/ClubMatchList.css";
import { MatchButton } from "./MatchButton.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { Segments } from "./Tabs.jsx";
import { tr } from "../utils/i18n.js";
import { EmptyState, Badge } from "@anish-thapa4/forma";
import { useState } from "react";
import { pending, matchLabel, score, scored } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";
import { ClubCrest } from "./ClubCrest.jsx";

/**
 * Renders a club's next 5 fixtures and last 5 completed results, with compact mobile tabs when both exist.
 * Assumes `games` is sorted oldest first.
 * @param props
 */
export default function ClubMatchList({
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
      {!compact && <SeasonNumbers team={team} games={games} />}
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

/**
 * Renders a section of upcoming or completed match cards from the perspective of `team` (club score first).
 * @param props
 */
function MatchGroup({ team, games, hour12, upcoming }) {
  const title = upcoming ? "Next fixtures" : "Recent results";
  return (
    <section
      className={upcoming ? "next-games" : "recent-games"}
      aria-label={tr(title)}
    >
      <div className="flex justify-between gap-2 font-semibold">
        {tr(title)}
        <span className="text-muted">
          {upcoming ? tr("Local time") : tr("Club score first")}
        </span>
      </div>
      {!games.length && (
        <EmptyState
          icon={null}
          title={
            upcoming
              ? tr("No upcoming fixtures scheduled.")
              : tr("No completed matches yet.")
          }
        />
      )}
      <div
        className="match-cards"
        role="group"
        aria-label={tr(title)}
        tabIndex={0}
      >
        {games.map((game) => {
          const { teams, date: at, competition } = game;
          const home = teams[0].id === team.id;
          const [club, other] = home ? teams : [teams[1], teams[0]];
          const result = club.win ? "W" : other.win ? "L" : "D";
          return (
            <MatchButton
              game={game}
              ref={revealOnEntry}
              key={at + other.id + competition}
              className="club-game"
            >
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
                    {scored(game) && score(game, [club, other]) + " · "}
                    <MatchStatus game={game} hour12={hour12} />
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
            </MatchButton>
          );
        })}
      </div>
    </section>
  );
}

function SeasonNumbers({ team, games }) {
  const played = completed(games, [team.id]);
  const record = recordFor(played, team.id);
  if (!record) return null;
  return (
    <section className="season-numbers">
      <b>
        {tr("Season form")} · {played.length}{" "}
        {tr(played.length === 1 ? "match" : "matches")}
      </b>
      <dl>
        {[
          ["Win rate", record.winRate + "%"],
          ["Goals per game", record.rate],
          ["Clean sheets", record.clean],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{tr(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
