import { revealOnEntry } from "../utils/motion.js";
import { Reminder } from "../components/Reminder.jsx";
import { Plus, Star } from "lucide-react";
import { TrackedClub } from "../components/TrackedClub.jsx";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { competitionNames, date, time } from "../utils/football.js";

// Build a single chronological schedule, including cup games and shared fixtures only once.
export function MyClubs({
  hour12,
  changes,
  name,
  clubs,
  trackedIds,
  data,
  track,
  openPicker,
  onLeagueSelect,
}) {
  const saved = trackedIds.filter((id) => clubs[id]);
  const upcoming = data
    .flatMap((competition, index) =>
      competition.games
        .filter(
          (game) =>
            !game.done &&
            new Date(game.date) > Date.now() &&
            game.teams.some((team) => saved.includes(team.id)),
        )
        .map((game) => ({ ...game, competition: competitionNames[index] })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const add = (
    <button className="pill on" onClick={openPicker}>
      <Plus size={15} />
      Track a club
    </button>
  );
  return (
    <section className="favorites">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words">
            {name.trim() ? name.trim() + "’s clubs" : "My Clubs"}
          </h1>
          <small>
            {saved.length
              ? saved.length +
                " " +
                (saved.length === 1 ? "club" : "clubs") +
                " · Saved on this device"
              : "Your personal football calendar"}
          </small>
        </div>
        {saved.length > 0 && add}
      </div>
      {changes.length > 0 && (
        <details className="card mb-5 px-4">
          <summary className="cursor-pointer py-4 font-display text-base font-bold">
            Since your last visit · {changes.length}
          </summary>
          {changes.map((change) => (
            <div
              key={change.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3"
            >
              <div>
                <b>{change.name}</b>
                <small>
                  {change.league} ·{" "}
                  {date(change.from, { month: "short", day: "numeric" })} –{" "}
                  {date(change.to, { month: "short", day: "numeric" })}
                </small>
              </div>
              <b className="tabular-nums">
                {change.rank} · {change.points}
              </b>
            </div>
          ))}
        </details>
      )}
      {!saved.length ? (
        <div className="card welcome">
          <div className="favorite-emblem">
            <Star size={33} strokeWidth={1.6} />
          </div>
          <h2>Who do you support?</h2>
          <p>
            Pick your clubs to see their form, league positions and upcoming
            matches together.
          </p>
          {add}
        </div>
      ) : (
        <div className="grid items-start gap-6 min-[850px]:grid-cols-2">
          <div className="grid gap-4">
            {saved.map((id) => (
              <TrackedClub
                key={id}
                teams={clubs[id]}
                remove={() => track(id)}
                onLeagueSelect={onLeagueSelect}
              />
            ))}
          </div>
          <div>
            <h3 className="mb-3">Up next</h3>
            {upcoming.length > 0 && (
              <small className="mb-3">
                Alerts run while Ludos is open, 15 minutes before kickoff.
              </small>
            )}
            <div
              className="card upcoming divide-y divide-line"
              role="region"
              tabIndex={0}
              aria-label="Upcoming matches"
            >
              {!upcoming.length && <p>No upcoming matches scheduled.</p>}
              {upcoming.map((game) => (
                <div
                  key={game.competition + game.date + game.teams[0].id}
                  ref={revealOnEntry}
                  className="p-4"
                >
                  <small className="mb-2">
                    {game.competition} · {date(game.date)}
                  </small>
                  <div className="flex items-center justify-between gap-2">
                    <div className="grid gap-2">
                      {game.teams.map((team) => (
                        <div
                          className="flex items-center gap-2 font-semibold"
                          key={team.id}
                        >
                          <ClubCrest team={team} size={21} />
                          {team.name}
                        </div>
                      ))}
                    </div>
                    <time className="shrink-0 rounded-full bg-canvas px-3 py-1.5 font-bold tabular-nums">
                      {time(game.date, hour12)}
                    </time>
                  </div>
                  <Reminder game={game} competition={game.competition} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
