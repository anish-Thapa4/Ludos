import { createContext, useContext } from "react";
import { competitionNames } from "../data/competitions.mjs";
import { updating, matchLabel } from "../utils/matchday.mjs";
import { tr } from "../utils/i18n.js";

export const MatchContext = createContext(null);

export function useUnavailable(game, competition) {
  const { live } = useContext(MatchContext);
  const index =
    game?.competitionIndex ??
    competitionNames.indexOf(competition ?? game?.competition);
  return (
    game &&
    (game.state === "live" || updating(game)) &&
    live.failedFeeds.has(index)
  );
}

export function RetryScore({ game, competition }) {
  const { live } = useContext(MatchContext);
  const unavailable = useUnavailable(game, competition);
  if (!unavailable) return null;
  return (
    <button
      className="pill score-retry"
      disabled={live.refreshing}
      onClick={() =>
        live.retry(
          game.competitionIndex ??
            competitionNames.indexOf(competition ?? game.competition),
        )
      }
    >
      {tr("Retry")}
    </button>
  );
}
export function MatchStatus({ game, competition, hour12, children }) {
  const unavailable = useUnavailable(game, competition);
  return unavailable
    ? tr("Score unavailable")
    : (children ?? tr(matchLabel(game, hour12)));
}

export function TeamLink({ team, children, className }) {
  const { clubs, goToClub } = useContext(MatchContext);
  const target = clubs[team.id]?.[0];
  return target ? (
    <button
      className={className}
      aria-label={team.name + " · View standings"}
      onClick={() => goToClub(target)}
    >
      {children}
    </button>
  ) : (
    <div className={className}>{children}</div>
  );
}
