import { Check, Star, Trophy } from "lucide-react";
import { FormGuide } from "./FormGuide.jsx";

// Keep the six metrics in one line on wide screens and two rows on phones.
export function StandingDetails({ team, tracked, onToggle, showStats }) {
  const [, played, won, drawn, lost, scored, conceded, , points] = team.stats;
  const outcomes = [
    ["Won", won],
    ["Drawn", drawn],
    ["Lost", lost],
  ];
  const metrics = [
    ["Played", played],
    ...outcomes,
    ["Goals for", scored],
    ["Goals against", conceded],
  ];
  return (
    <div className="expanded border-t border-dashed border-line px-3 py-4 sm:px-4 sm:py-3">
      <dl className="grid grid-cols-3 gap-2 min-[720px]:grid-cols-6">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 rounded-2xl border border-line bg-surface px-2.5 py-3 sm:py-2 sm:px-3"
          >
            <dt className="text-[11px] font-medium text-muted sm:text-xs">
              {label}
            </dt>
            <dd className="font-display text-2xl leading-tight font-bold tabular-nums sm:text-xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="record-summary">
        <div>
          <div
            aria-hidden="true"
            className="record-bar mt-4 flex h-3 sm:mt-3 sm:h-1.5 overflow-hidden rounded-full bg-surface"
          >
            {outcomes.map(([label, value]) => (
              <span
                key={label}
                className={"record-" + label}
                style={{ flexGrow: Number(value) }}
              />
            ))}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-muted">
            {outcomes.map(([label, value]) => (
              <span className="flex items-center gap-1" key={label}>
                <i className={"size-2.5 rounded-xs record-" + label} />
                {label} {value}
              </span>
            ))}
          </div>
        </div>
        <div className="record-actions">
          {team.form.length > 0 && (
            <div className="flex items-center gap-2 text-muted">
              Last five <FormGuide team={team} />
            </div>
          )}
          <button onClick={() => showStats(team.id)}>
            <Trophy size={15} /> Trophy stats
          </button>
          <button
            aria-label={tracked ? "Remove from My Clubs" : "Add to My Clubs"}
            aria-pressed={tracked}
            onClick={onToggle}
          >
            {tracked ? <Check size={16} /> : <Star size={15} />}
            {tracked ? "In My Clubs" : "Add to My Clubs"}
          </button>
        </div>
      </div>
      {(+played > 0 || team.zone) && (
        <p className="mt-3 text-[13px] leading-relaxed text-muted sm:text-xs">
          Right now: {team.zone && team.zone + ". "}
          {+played > 0 && (
            <>
              {(points / played).toFixed(2)} points per game,{" "}
              {(scored / played).toFixed(1)} goals scored per game.
            </>
          )}
        </p>
      )}
    </div>
  );
}
