import { revealOnEntry } from "../utils/motion.js";
import { tr } from "../utils/i18n.js";
import * as standing from "../data/stats.mjs";
import { useState, useEffect, useMemo } from "react";
import { current, useArchive } from "../data/season.js";
import { SeasonPicker } from "../components/Season.jsx";
import { Badge, Action } from "@anish-thapa4/forma";
import { ArrowRight, Star, Trophy, ChartColumn, BookOpen } from "lucide-react";
import { Dropdown } from "../components/Dropdown.jsx";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { leagueOptions } from "../data/competitions.mjs";
import { clubPath, competitionPath } from "../data/routes.mjs";
import { Tabs } from "../components/Tabs.jsx";
import { date, scrollToTop } from "../utils/football.js";
import { ClubPicker } from "../components/ClubPicker.jsx";
import { FootballOverview, YourMatchday } from "../components/Matchday.jsx";
import { Skeleton } from "../components/Skeleton.jsx";
import { UpdateStatus } from "../components/UpdateStatus.jsx";
import { read, save } from "../utils/storage.js";
import {
  matchLabel,
  scored,
  pending,
  freshness,
  localDay,
  scheduleFor,
} from "../utils/matchday.mjs";
import "./home/preview.css";
import "./home/matchday.css";

const views = ["Standings", "Results", "Fixtures"];
function PreviewGames({ games, hour12, future }) {
  if (!games.length)
    return (
      <p className="demo-empty">
        {future ? tr("No upcoming fixtures scheduled.") : tr("No results yet.")}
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
        <div
          ref={revealOnEntry}
          className="demo-game"
          key={game.date + game.teams[0].id}
        >
          <div>
            {game.teams.map((team) => (
              <div className="demo-team" key={team.id} data-win={team.win}>
                <ClubCrest team={team} size={18} />
                <span>{team.name}</span>
                {scored(game) && <b>{team.score}</b>}
              </div>
            ))}
          </div>
          <Badge>
            <span data-state={game.state}>{matchLabel(game, hour12)}</span>
          </Badge>
          {game.note && <small>{game.note}</small>}
        </div>
      ))}
    </section>
  ));
}

export function Home({
  loading,
  preview,
  select,
  clubSearchOrder,
  data,
  league,
  trackedIds,
  track,
  hour12,
  openTab,
  clubs,
  changes,
  openPicker,
  active,
  refreshing,
  notice,
  dismiss,
}) {
  const [onboarding, showPicker] = useState(
    () => !trackedIds.length && !read("onboarded"),
  );
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const update = () => tick(Date.now());
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const personal = trackedIds.length > 0;
  const schedule = useMemo(
    () => scheduleFor(data, personal ? trackedIds : null),
    [data, trackedIds, personal],
  );
  function finish() {
    save("onboarded", true);
    showPicker(false);
    dismiss();
    scrollToTop();
  }
  const id = preview ?? league;
  const [year, changeYear] = useState(current);
  const archive = useArchive(id, year);
  const past = year !== current;
  const feed = past ? archive.feed : data[id];
  const [chosen, setTab] = useState(null);
  const today =
    !past &&
    !personal &&
    feed?.games.filter((g) => !g.status && localDay(g.date) === localDay(now));
  const tab =
    chosen ??
    (today?.length ? (today.some((g) => pending(g, now)) ? 2 : 1) : 0);
  const table = feed?.table ?? [];
  const rows = table.filter(
    (team, i) => i < 5 || (!past && trackedIds.includes(team.id)),
  );
  const { updated, stale } = freshness(data, active, now, [
    ...new Set([id, ...schedule.map((g) => g.competitionIndex)]),
  ]);
  const future = tab === 2;
  const games =
    tab && feed
      ? feed.games
          .filter((g) => (future ? pending(g, now) : g.done))
          .sort((a, b) => (future ? 1 : -1) * a.date.localeCompare(b.date))
      : [];
  const path = competitionPath(id, year);
  return (
    <article className="ludos-home">
      {onboarding && (
        <ClubPicker
          {...{ clubs, trackedIds, track, finish, openPicker, clubSearchOrder }}
        />
      )}
      <div className="matchday-layout">
        {personal && loading ? (
          <Skeleton label={tr("Loading matches…")} compact />
        ) : personal ? (
          <YourMatchday
            games={schedule}
            {...{ data, clubs, trackedIds, changes, now, hour12 }}
          />
        ) : (
          <FootballOverview
            games={schedule}
            {...{ now, hour12, openPicker, onboarding }}
          />
        )}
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
                <Skeleton compact label={tr("Loading season…")} />
              )}
            </div>
          ) : (
            <>
              <div className="demo-label">
                <Badge>{past ? tr("Archive") : tr("Current")}</Badge>
                {tab ? (
                  <>
                    {games.length}{" "}
                    {games.length === 1 ? tr("match") : tr("matches")}
                    <span className="demo-time">
                      {future ? tr("Local time") : tr("Latest first")}
                    </span>
                  </>
                ) : (
                  <>
                    {feed.table.length} {tr("clubs")} <span>Pts</span>
                  </>
                )}
              </div>
              <div
                key={id + "-" + year + "-" + tab}
                className="demo-scroll"
                role={tab ? "region" : "table"}
                aria-label={"League " + views[tab].toLowerCase()}
              >
                {!tab && (
                  <div role="row" className="sr-only">
                    <span role="columnheader">Pos</span>
                    <span role="columnheader">{tr("Team")}</span>
                    <span role="columnheader">Pts</span>
                    {!past && <span role="columnheader">{tr("My Clubs")}</span>}
                  </div>
                )}
                {tab ? (
                  <PreviewGames
                    games={games.slice(0, 4)}
                    {...{ hour12, future }}
                  />
                ) : (
                  rows.map((team, index) => {
                    const saved = trackedIds.includes(team.id);
                    const Team = past ? "div" : "a";
                    return (
                      <div key={team.id}>
                        {team.group &&
                          rows[index - 1]?.group !== team.group && (
                            <small className="demo-group">{team.group}</small>
                          )}
                        <div
                          ref={revealOnEntry}
                          className="demo-row"
                          role="row"
                          data-followed={!past && saved}
                        >
                          <small role="cell">{standing.rank(team)}</small>
                          <div role="cell" className="grow min-w-0">
                            <Team
                              className="demo-club"
                              href={past ? undefined : clubPath(team)}
                            >
                              <ClubCrest team={team} size={23} />
                              {team.name}
                            </Team>
                          </div>
                          <b role="cell">{standing.points(team)}</b>
                          {!past && (
                            <div role="cell">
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
                            </div>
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
                {tab
                  ? tr(tab === 1 ? "All results" : "All fixtures")
                  : tr("Full standings")}{" "}
                <ArrowRight size={16} />
              </a>
            </>
          )}
        </section>
      </div>
      <UpdateStatus {...{ hour12, updated, stale, refreshing, notice }} />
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
