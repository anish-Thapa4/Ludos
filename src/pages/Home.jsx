import { useState } from "react";
import { current, useArchive } from "../data/season.js";
import { SeasonPicker } from "../components/Season.jsx";
import { Badge, Action, Loading } from "@anish-thapa4/forma";
import { ArrowRight, Star, Trophy, ChartColumn, BookOpen } from "lucide-react";
import { Dropdown } from "../components/Dropdown.jsx";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { leagueOptions } from "../data/competitions.mjs";
import { clubPath, competitionPath } from "../data/routes.mjs";
import { Tabs } from "../components/Tabs.jsx";
import { date, time } from "../utils/football.js";
import "./home.css";

const views = ["Standings", "Results", "Fixtures"];
function PreviewGames({ games, hour12, future }) {
  if (!games.length)
    return (
      <p className="demo-empty">
        {future ? "No upcoming fixtures scheduled." : "No results yet."}
      </p>
    );
  const days = Object.groupBy(games, (g) => new Date(g.date).toDateString());
  return Object.entries(days).map(([day, list]) => (
    <section key={day} className="demo-day">
      <h3>
        {date(day, {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </h3>
      {list.map((game) => (
        <div className="demo-game" key={game.date + game.teams[0].id}>
          <div>
            {game.teams.map((team) => (
              <div className="demo-team" key={team.id} data-win={team.win}>
                <ClubCrest team={team} size={18} />
                <span>{team.name}</span>
                {!future && <b>{team.score}</b>}
              </div>
            ))}
          </div>
          <Badge>
            {future ? (game.timeTBD ? "TBD" : time(game.date, hour12)) : "FT"}
          </Badge>
          {game.note && <small>{game.note}</small>}
        </div>
      ))}
    </section>
  ));
}

export function Home({ data, league, trackedIds, track, hour12, openTab }) {
  const [id, select] = useState(league);
  const [year, changeYear] = useState(current);
  const archive = useArchive(id, year);
  const past = year !== current;
  const feed = past ? archive.feed : data[id];
  const [tab, setTab] = useState(0);
  const future = tab === 2;
  const games =
    tab && feed
      ? feed.games
          .filter((g) =>
            future ? !g.done && Date.parse(g.date) > Date.now() : g.done,
          )
          .sort((a, b) => (future ? 1 : -1) * a.date.localeCompare(b.date))
      : [];
  const path = competitionPath(id, year);
  return (
    <article className="ludos-home">
      <section className="welcome-hero card">
        <div className="kick-copy">
          <span>Welcome to Ludos</span>
          <h1>
            It’s matchday<span>.</span>
          </h1>
          <p>
            Check the table, catch up on results and see who plays next. Star a
            club to build your own match calendar.
          </p>
          <div>
            <a href={path}>
              Explore leagues <ArrowRight size={17} />
            </a>
            <a href="./my-clubs/">
              <Star size={16} />
              My Clubs {trackedIds.length || ""}
            </a>
          </div>
        </div>
        <section className="league-demo card" data-past={past}>
          <div className="preview-controls">
            <Dropdown
              label="Preview league"
              options={leagueOptions}
              value={id}
              onChange={select}
            />
            <SeasonPicker
              id={id}
              year={year}
              change={(y) => {
                if (y !== current && future) setTab(1);
                changeYear(y);
              }}
            />
          </div>
          <Tabs
            className="demo-tabs"
            label="League preview"
            items={past ? views.slice(0, 2) : views}
            value={tab}
            onChange={setTab}
          />
          {!feed ? (
            <div className="preview-loading" role="status">
              {archive.error ? (
                <Action onClick={archive.retry}>
                  Season unavailable · Retry
                </Action>
              ) : (
                <Loading label="Loading season…" />
              )}
            </div>
          ) : (
            <>
              <div className="demo-label">
                <Badge>{past ? "Archive" : "Current"}</Badge>
                {tab ? (
                  <>
                    {games.length} {games.length === 1 ? "match" : "matches"}
                    <span className="demo-time">
                      {future ? "Local time" : "Latest first"}
                    </span>
                  </>
                ) : (
                  <>
                    {feed.table.length} clubs <span>Pts</span>
                  </>
                )}
              </div>
              <div
                key={id + "-" + year + "-" + tab}
                className="demo-scroll"
                role="region"
                aria-label={"League " + views[tab].toLowerCase()}
                tabIndex={0}
              >
                {tab ? (
                  <PreviewGames {...{ games, hour12, future }} />
                ) : (
                  feed.table.map((team, index) => {
                    const saved = trackedIds.includes(team.id);
                    const Team = past ? "div" : "a";
                    return (
                      <div key={team.id}>
                        {team.group &&
                          feed.table[index - 1]?.group !== team.group && (
                            <small className="demo-group">{team.group}</small>
                          )}
                        <div className="demo-row">
                          <Team
                            className="demo-club"
                            href={past ? undefined : clubPath(team)}
                          >
                            <small>{team.stats[0]}</small>
                            <ClubCrest team={team} size={23} />
                            {team.name}
                          </Team>
                          <b>{team.stats[8]}</b>
                          {!past && (
                            <Action
                              aria-label={
                                (saved ? "Unfollow " : "Follow ") + team.name
                              }
                              aria-pressed={saved}
                              onClick={() => track(team.id)}
                            >
                              <Star
                                size={17}
                                fill={saved ? "currentColor" : "none"}
                              />
                            </Action>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <a
                className="demo-more"
                href={path}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey)
                    openTab(id, tab);
                }}
              >
                {tab ? "All " + views[tab].toLowerCase() : "Full standings"}{" "}
                <ArrowRight size={16} />
              </a>
            </>
          )}
        </section>
      </section>
      <div className="welcome-links">
        {[
          [Trophy, "Cups", "Follow the road to the final.", "cups"],
          [ChartColumn, "Stats", "Compare club trophy records.", "stats"],
          [BookOpen, "Learn", "Get to grips with the rules.", "learn"],
        ].map(([Icon, name, copy, url]) => (
          <a href={"./" + url + "/"} className="card" key={url}>
            <Icon size={21} />
            <span>
              <strong>{name}</strong>
              <small>{copy}</small>
            </span>
            <ArrowRight size={16} />
          </a>
        ))}
      </div>
    </article>
  );
}
