import { MatchStatus, RetryScore } from "./MatchStatus.jsx";
import { competitionNames, codes } from "../data/competitions.mjs";
import { Action, Loading } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { lazy, Suspense, useState } from "react";
import { scored } from "../utils/matchday.mjs";
import { useMatchOptions } from "./Reminder.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { date } from "../utils/football.js";
import { Check, ChevronRight } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

const KnockoutDetails = lazy(() => import("./KnockoutDetails.jsx"));

function OpenGame({ games, hour12, code, openTie }) {
  const [open, setOpen] = useState(false);
  const game = games.find(Boolean);
  if (!game) return null;
  return (
    <>
      <Action
        className="open-game"
        aria-haspopup="dialog"
        aria-label={
          tr("Match details") +
          ": " +
          game.teams.map((t) => t.name).join(" vs ")
        }
        onClick={() => (openTie ? openTie(games) : setOpen(true))}
      >
        <ChevronRight size={14} />
      </Action>
      {open && (
        <Suspense fallback={<Loading />}>
          <KnockoutDetails
            games={games}
            code={code}
            hour12={hour12}
            close={() => setOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}

/**
 * Renders a single knockout tie card with teams, scores, winner mark, or a TBD placeholder before the draw.
 * @param props
 */
export function CupTie({ match, legs, code, openTie }) {
  const { hour12 } = useMatchOptions();
  if (legs)
    return (
      <TwoLegTie legs={legs} hour12={hour12} code={code} openTie={openTie} />
    );
  return (
    <div ref={revealOnEntry} className="card tie">
      {match ? (
        <>
          <OpenGame
            games={[match]}
            hour12={hour12}
            code={code}
            openTie={openTie}
          />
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
          <small data-state={match.state}>
            <MatchStatus
              game={match}
              hour12={hour12}
              competition={competitionNames[codes.indexOf(code)]}
            />
            <RetryScore
              game={match}
              competition={competitionNames[codes.indexOf(code)]}
            />
          </small>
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

function TwoLegTie({ legs, hour12, code, openTie }) {
  const [first, second] = legs;
  const teams = (first ?? second)?.teams ?? [null, null];
  const note = second?.note?.replace(/^2nd leg\s*[-–]?\s*/i, "");
  return (
    <div ref={revealOnEntry} className="card tie two-leg">
      <OpenGame games={legs} hour12={hour12} code={code} openTie={openTie} />
      <table>
        <thead>
          <tr>
            <th>{tr(openTie ? "Team" : "Club")}</th>
            <th>Leg 1</th>
            <th>Leg 2</th>
            <th>Agg.</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((team, i) => {
            const scores = [first, second].map((game) =>
              game && scored(game)
                ? game.teams.find((t) => t.id === team.id)?.score
                : null,
            );
            const total = scores.every((score) => score != null)
              ? Number(scores[0]) + Number(scores[1])
              : "–";
            return (
              <tr
                key={team?.id ?? i}
                className={
                  second?.done &&
                  second.teams.find((t) => t.id === team.id)?.win
                    ? "advanced"
                    : ""
                }
              >
                <th scope="row">
                  <span className="flex items-center gap-1">
                    {team && <ClubCrest team={team} size={18} />}
                    {team?.name ?? "TBD"}
                  </span>
                </th>
                <td>{scores[0] ?? "–"}</td>
                <td>{scores[1] ?? "–"}</td>
                <td>
                  <b>{total}</b>
                  {second?.done &&
                    second.teams.find((t) => t.id === team?.id)?.pens !=
                      null && (
                      <small className="block">
                        ({second.teams.find((t) => t.id === team.id).pens} pens)
                      </small>
                    )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {[first, second].map((game, i) => (
        <small className="block leg-detail" key={i} data-state={game?.state}>
          Leg {i + 1} ·{" "}
          {game ? (
            <>
              <time dateTime={game.date}>
                {date(game.date, { day: "numeric", month: "short" })}
              </time>{" "}
              ·{" "}
              <MatchStatus
                game={game}
                hour12={hour12}
                competition={competitionNames[codes.indexOf(code)]}
              />
              <RetryScore
                game={game}
                competition={competitionNames[codes.indexOf(code)]}
              />{" "}
              · {game.teams[0].name} home
            </>
          ) : (
            "TBD"
          )}
        </small>
      ))}
      {note && <small className="block leg-note">{note}</small>}
    </div>
  );
}
