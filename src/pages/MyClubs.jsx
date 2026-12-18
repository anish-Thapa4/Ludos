import { Action as FormaAction } from "@anish-thapa4/forma";
import { Accordion } from "@anish-thapa4/forma";
import { MatchList } from "../components/MatchList.jsx";
import { Segments } from "@anish-thapa4/forma";
import { useState } from "react";
import { Plus, Star } from "lucide-react";
import { TrackedClub } from "../components/TrackedClub.jsx";

import { competitionNames, date } from "../utils/football.js";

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
  const [view, setView] = useState("Up next");
  const schedule = data
    .flatMap((competition, index) =>
      competition.games
        .filter(
          (game) =>
            (game.done || new Date(game.date) > Date.now()) &&
            game.teams.some((team) => saved.includes(team.id)),
        )
        .map((game) => ({ ...game, competition: competitionNames[index] })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const add = (
    <FormaAction className="pill on" onClick={openPicker}>
      <Plus size={15} />
      Track a club
    </FormaAction>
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
        <section className="card mb-5 px-4">
          <Accordion
            items={[
              {
                title: "Since your last visit · " + changes.length,
                content: (
                  <>
                    {changes.map((change) => (
                      <div
                        key={change.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3"
                      >
                        <div>
                          <b>{change.name}</b>
                          <small>
                            {change.league} ·{" "}
                            {date(change.from, {
                              month: "short",
                              day: "numeric",
                            })}{" "}
                            –{" "}
                            {date(change.to, {
                              month: "short",
                              day: "numeric",
                            })}
                          </small>
                        </div>
                        <b className="tabular-nums">
                          {change.rank} · {change.points}
                        </b>
                      </div>
                    ))}
                  </>
                ),
              },
            ]}
          />
        </section>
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
          <div
            className="tracked-list"
            role="region"
            aria-label="Tracked clubs"
            tabIndex={0}
          >
            {saved.map((id) => (
              <TrackedClub
                key={id}
                teams={clubs[id]}
                remove={() => track(id)}
                onLeagueSelect={onLeagueSelect}
              />
            ))}
          </div>
          <div className="min-w-0 grid gap-3">
            <Segments
              shortTooltip
              label="Club schedule"
              values={["Up next", "Past games"]}
              value={view}
              onChange={setView}
            />
            <MatchList
              games={schedule}
              clubs={saved.map((id) => clubs[id][0])}
              future={view === "Up next"}
              hour12={hour12}
            />
          </div>
        </div>
      )}
    </section>
  );
}
