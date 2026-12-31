import { Action } from "@anish-thapa4/forma";
import { useState } from "react";
import { Clock3, Eye } from "lucide-react";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
import { MatchStatus, RetryScore } from "../../components/MatchStatus.jsx";
import { Reminder } from "../../components/Reminder.jsx";
import { scored } from "../../utils/matchday.mjs";
import { tr } from "../../utils/i18n.js";

export default function Fixture({ game, hour12, star, hide, clash }) {
  const [revealed, reveal] = useState(false);
  const played = scored(game);
  const masked = hide && played && !revealed;
  const title = game.teams.map((team) => team.name).join(" vs ");
  const content = (
    <>
      <span className="plan-time">
        {masked ? (
          <>
            <Eye size={16} />
            {tr("Reveal")}
          </>
        ) : (
          <MatchStatus game={game} hour12={hour12} />
        )}
      </span>
      <span className="plan-teams">
        {game.teams.map((team) => (
          <span key={team.id} className="plan-side">
            <ClubCrest team={team} size={23} />
            <span>{team.name}</span>
            {played && !masked && (
              <b>
                {team.score ?? "–"}
                {team.pens != null && <small>({team.pens})</small>}
              </b>
            )}
          </span>
        ))}
      </span>
    </>
  );
  return (
    <div className="plan-row">
      {masked ? (
        <Action
          type="button"
          className="plan-fixture"
          aria-label={tr("Reveal score") + " · " + title}
          onClick={() => reveal(true)}
        >
          {content}
        </Action>
      ) : (
        <MatchButton game={game} className="plan-fixture">
          {content}
        </MatchButton>
      )}
      <div className="plan-tools">
        {!played &&
          (!game.national ||
            game.teams.every((t) => /^[A-Z]{3}$/.test(t.id))) && (
            <Reminder game={game} competition={game.competition} />
          )}
        {star}
        {!masked && <RetryScore game={game} />}
      </div>
      {clash && (
        <small className="plan-conflict">
          <Clock3 size={14} />
          {tr("Overlaps another starred match")}
        </small>
      )}
    </div>
  );
}
