import { tr } from "../utils/i18n.js";
import * as standing from "../data/stats.mjs";
import { ClubCups } from "./ClubCups.jsx";
import { Action, Badge } from "@anish-thapa4/forma";
import { Check, Star, Trophy } from "lucide-react";
import { ClubMatches } from "./ClubMatches.jsx";
import { color } from "../utils/football.js";
import "../styles/StandingDetails.css";

/**
 * Expanded club panel inside a standings row or tracked-club card showing record bar, cup ties, and recent/next games.
 * @param props
 */
export function StandingDetails({
  team,
  recordOnly = false,
  tracked,
  onToggle,
  showStats,
  hour12,
}) {
  const {
    played,
    wins: won,
    draws: drawn,
    losses: lost,
    goalsFor: scored,
    goalsAgainst: conceded,
    points,
  } = standing.summary(team);
  const outcomes = [
    ["Won", won, "W"],
    ["Drawn", drawn, "D"],
    ["Lost", lost, "L"],
  ];
  const metrics = [
    ...outcomes,
    ["Played", played],
    ["Goals for", scored],
    ["Goals against", conceded],
  ];
  return (
    <div className="expanded">
      <div className="record-summary">
        <div className="record-context">
          {team.zone && (
            <Badge>
              <span
                className="zone-dot"
                style={{ background: color(team.zone) }}
              />
              {team.zone}
            </Badge>
          )}
          {+played > 0 && (
            <span>
              {(points / played).toFixed(2)} pts per match ·{" "}
              {Math.round((won * 100) / played)}% wins
            </span>
          )}
        </div>
        {showStats && (
          <div className="record-actions">
            <Action onClick={() => showStats(team.id)}>
              <Trophy size={15} />
              Trophy stats
            </Action>
            <Action
              aria-label={
                tracked ? tr("Remove from My Clubs") : tr("Add to My Clubs")
              }
              aria-pressed={tracked}
              onClick={onToggle}
            >
              {tracked ? <Check size={15} /> : <Star size={15} />}
              {tracked ? tr("In My Clubs") : tr("Add to My Clubs")}
            </Action>
          </div>
        )}
      </div>
      <div className="record-metrics">
        <dl>
          {metrics.map(([label, value, result]) => (
            <div key={label}>
              <dt>
                {result && <span className={"zone-dot " + result} />}
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="record-bar" aria-hidden="true">
          {outcomes.map(([label, value, result]) => (
            <span
              key={label}
              className={result}
              style={{ flexGrow: Number(value) }}
            />
          ))}
        </div>
      </div>
      {showStats && <ClubCups team={team} compact />}
      {!recordOnly && <ClubMatches team={team} hour12={hour12} compact />}
    </div>
  );
}
