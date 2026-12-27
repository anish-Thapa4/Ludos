import { MatchStatus } from "../../components/MatchStatus.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
// Preview a league independently of the selected full Leagues route.
import { revealOnEntry } from "../../utils/motion.js";
import { tr } from "../../utils/i18n.js";
import * as standing from "../../data/stats.mjs";
import { useState } from "react";
import { current, useArchive } from "../../data/season.js";
import { SeasonPicker } from "../../components/Season.jsx";
import { EmptyState, Badge, Action } from "@anish-thapa4/forma";
import { ArrowRight, Star } from "lucide-react";
import { Dropdown } from "../../components/Dropdown.jsx";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { leagueOptions } from "../../data/competitions.mjs";
import { clubPath, competitionPath } from "../../data/routes.mjs";
import { Tabs } from "../../components/Tabs.jsx";
import { date } from "../../utils/football.js";
import { Skeleton } from "../../components/Skeleton.jsx";
import { scored, pending, localDay } from "../../utils/matchday.mjs";

const views = ["Standings", "Results", "Fixtures"];
/**
 * Groups previewed fixtures or results by calendar day inside the Home league preview card.
 * @param props
 */
function PreviewGames({ games, hour12, future }) {
  if (!games.length)
    return (
      <EmptyState
        icon={<img src="./football.svg" width="26" height="26" alt="" />}
        title={
          future ? tr("No upcoming fixtures scheduled.") : tr("No results yet.")
        }
      />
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
        <MatchButton
          game={game}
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
            <span data-state={game.state}>
              <MatchStatus game={game} hour12={hour12} />
            </span>
          </Badge>
          {game.note && <small>{game.note}</small>}
        </MatchButton>
      ))}
    </section>
  ));
}

/**
 * Self-contained league preview card on Home that tracks its own season archive and tab independently of the Leagues page.
 * Defaults to fixtures/results when matches are on today for visitors without followed clubs.
 * @param props
 */
export function LeaguePreview({
  id,
  select,
  data,
  now,
  personal,
  trackedIds,
  hour12,
  track,
  openTab,
}) {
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
  const future = tab === 2;
  const games =
    tab && feed
      ? feed.games
          .filter((g) => (future ? pending(g, now) : g.done))
          .sort((a, b) => (future ? 1 : -1) * a.date.localeCompare(b.date))
      : [];
  const path = competitionPath(id, year);
  return (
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
            <Action onClick={archive.retry}>Season unavailable · Retry</Action>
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
              <PreviewGames games={games.slice(0, 4)} {...{ hour12, future }} />
            ) : (
              rows.map((team, index) => {
                const saved = trackedIds.includes(team.id);
                const Team = past ? "div" : "a";
                return (
                  <div key={team.id}>
                    {team.group && rows[index - 1]?.group !== team.group && (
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
  );
}
