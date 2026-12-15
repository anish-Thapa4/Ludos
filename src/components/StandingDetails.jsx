import { Star } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";
import { date, time } from "../utils/football.js";

// Groups a standings entry into its record, goals and next scheduled match.
export function StandingDetails({ team, tracked, onToggle }) {
  const [, played, won, drawn, lost, scored, conceded, difference, points] =
    team.stats;
  const record = [
    ["Played", played],
    ["Won", won],
    ["Drawn", drawn],
    ["Lost", lost],
  ];
  const goals = [
    ["Goals for", scored],
    ["Against", conceded],
    ["Goal diff.", difference],
    ["Points", points],
  ];
  const opponent = team.next?.teams.find((club) => club.id !== team.id);
  return (
    <div className="expanded mx-3 mb-3 rounded-2xl bg-surface p-3 text-ink ring-1 ring-line sm:mx-5 sm:p-4">
      <button
        className="track-action"
        aria-pressed={tracked}
        onClick={onToggle}
      >
        <Star size={16} fill={tracked ? "currentColor" : "none"} />
        {tracked ? "Remove from My Clubs" : "Add to My Clubs"}
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        {[record, goals].map((group) => (
          <dl
            key={group[0][0]}
            className="grid grid-cols-4 divide-x divide-line text-center"
          >
            {group.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="text-[11px] font-medium text-muted sm:text-xs">
                  {label}
                </dt>
                <dd className="font-display text-xl font-bold tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        ))}
      </div>
      {opponent && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-3 text-xs">
          <span className="font-medium text-muted">Next match</span>
          <ClubCrest team={opponent} size={18} />
          <span className="grow">{opponent.name}</span>
          <time className="text-muted" dateTime={team.next.date}>
            {date(team.next.date)} · {time(team.next.date)}
          </time>
        </div>
      )}
    </div>
  );
}
