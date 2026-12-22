import { Segments } from "./Tabs.jsx";
import { tr } from "../utils/i18n.js";
import { Action, Badge } from "@anish-thapa4/forma";
import { Star } from "lucide-react";
import { Dropdown } from "./Dropdown.jsx";
import { useState, useEffect } from "react";
import {
  codes,
  competitionNames,
  leagues,
  domestic,
} from "../data/competitions.mjs";
import { fetchPlayers } from "../data/feeds.js";

import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/analytics.mjs";
import "./Players.css";
import { goldenBoot, playerRecords } from "../utils/players.mjs";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
function useFeeds(ids) {
  const [feeds, set] = useState({});
  const key = ids.filter((i) => !feeds[i]).join(",");
  useEffect(() => {
    if (!key) return;
    let active = true;
    Promise.all(
      key.split(",").map(async (id) => [id, await fetchPlayers(codes[id])]),
    ).then((entries) => {
      if (active) set((old) => ({ ...old, ...Object.fromEntries(entries) }));
    });
    return () => {
      active = false;
    };
  }, [key]);
  return feeds;
}

export default function Players({
  trackedIds,
  personal,
  clubs,
  setPlayerOpen,
}) {
  const [saved, setSaved] = useState(() => read("trackedPlayers") ?? []);
  const [selected, open] = useState(() => {
    const id = new URLSearchParams(location.search).get("player");
    return /^\d+$/.test(id) ? id : null;
  });
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("player")) {
      url.searchParams.delete("player");
      history.replaceState(history.state, "", url);
    }
  }, []);

  const [expanded, expand] = useState(false);
  const [index, choose] = useState(leagues[0]);
  const [mode, change] = useState("Goals");
  const boot = mode === "Golden Boot";
  const feeds = useFeeds(
    selected || (personal && saved.length)
      ? leagues
      : personal
        ? []
        : boot
          ? domestic
          : [index],
  );
  const ready = leagues.every((i) => feeds[i]);
  const entries = leagues.flatMap((i) =>
    (feeds[i] ?? []).map((p) => ({ ...p, league: competitionNames[i] })),
  );
  function records(id) {
    return playerRecords(
      entries,
      id,
      saved.find((p) => p.id === id),
    );
  }
  const player =
    selected && (saved.find((p) => p.id === selected) ?? records(selected)[0]);
  const showing = !!player;
  useEffect(() => {
    setPlayerOpen(showing);
    return () => setPlayerOpen(false);
  }, [showing, setPlayerOpen]);
  function star(p) {
    const active = saved.some((v) => v.id === p.id);
    const full = !active && saved.length >= 20;
    return (
      <Action
        className={active ? "circle on" : "circle"}
        aria-label={(active ? "Unstar " : "Star ") + p.name}
        aria-pressed={active}
        disabled={full}
        title={full ? "20 players saved" : undefined}
        onClick={() => {
          const { id, name, teamId, team } = p;
          const next = active
            ? saved.filter((v) => v.id !== id)
            : [...saved, { id, name, teamId, team }];
          save("trackedPlayers", next);
          setSaved(next);
          if (!active) trackEvent("player_starred");
        }}
      >
        <Star size={16} fill={active ? "currentColor" : "none"} />
      </Action>
    );
  }
  function name(p) {
    return (
      <Action
        className="table-link"
        style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}
        onClick={() => open(p.id)}
      >
        {p.name}
      </Action>
    );
  }
  function totals(list) {
    if (!ready || !list.length)
      return (
        <small className="player-missing">
          {tr(!ready ? "Loading players…" : "No season data available")}
        </small>
      );
    return (
      <dl className="player-totals">
        {["Apps", "Goals", "Assists"].map((label) => (
          <div key={label}>
            <dt>{tr(label)}</dt>
            <dd>{list.reduce((sum, r) => sum + r[label.toLowerCase()], 0)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  function details(p) {
    const list = records(p.id);
    return (
      <div className="player-breakdown">
        <strong>{tr("Season total")}</strong>
        {totals(list)}
        {ready &&
          list.map((r) => (
            <section key={r.league}>
              <div className="player-line">
                <strong>{r.league}</strong>
                {r.apps > 0 && (
                  <small>
                    {(r.goals / r.apps).toFixed(2)} {tr("Goals")}/{tr("Apps")}
                  </small>
                )}
              </div>
              <div className="player-line">
                {[
                  ["Apps", r.apps],
                  ["Goals", r.goals, r.goalsRank],
                  ["Assists", r.assists, r.assistsRank],
                ].map(([label, value, rank]) => (
                  <div key={label}>
                    <small>{tr(label)}</small>
                    <div>
                      <b>{value}</b> {rank && <Badge>#{rank}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
      </div>
    );
  }
  const field = mode.toLowerCase() + "Rank";
  const rows = personal
    ? null
    : boot
      ? domestic.every((i) => feeds[i])
        ? goldenBoot(
            domestic.map((i) => ({
              code: codes[i],
              name: competitionNames[i],
              players: feeds[i],
            })),
          ).slice(0, 20)
        : null
      : feeds[index]
          ?.filter((p) => p[field])
          .sort((a, b) => a[field] - b[field])
          .slice(0, 20);
  return (
    <>
      {player && (
        <Sheet title={player.name} close={() => open(null)}>
          <div className="player-line player-club">
            <ClubCrest
              size={32}
              team={clubs[player.teamId]?.[0] ?? { name: player.team }}
            />
            <strong>{player.team}</strong>
            {star(player)}
            <Share
              path={
                location.pathname.slice(
                  new URL(document.baseURI).pathname.length,
                ) +
                "?player=" +
                (records(player.id)[0]?.id ?? player.id)
              }
            />
          </div>
          {details(player)}
        </Sheet>
      )}
      {personal ? (
        saved.length > 0 && (
          <section className="card p-4 mb-5 roster">
            <div className="flex items-center gap-2 mb-2">
              <h2>{tr("Your Players")}</h2>
              <Badge>{saved.length}</Badge>
              <small className="ml-auto">{tr("Season total")}</small>
            </div>
            <div
              className="scroll-list"
              role="region"
              aria-label={tr("Tracked players")}
              tabIndex={0}
            >
              {saved.map((p) => {
                const list = records(p.id);
                return (
                  <article key={p.id}>
                    <ClubCrest
                      team={clubs[p.teamId]?.[0] ?? { name: p.team }}
                      size={32}
                    />
                    <div className="min-w-0">
                      {name(p)}
                      <small className="block">{p.team}</small>
                    </div>
                    {totals(list)}
                    {star(p)}
                  </article>
                );
              })}
            </div>
          </section>
        )
      ) : (
        <section id="players" className="card p-4 player-board">
          <div className="leader-tools">
            <h1>{tr("Players")}</h1>
            {!boot && (
              <Dropdown
                label={tr("Player competition")}
                value={index}
                options={leagues.map((id) => ({
                  id,
                  name: competitionNames[id],
                }))}
                onChange={(id) => {
                  choose(id);
                  expand(false);
                }}
              />
            )}
            <Segments
              shortTooltip
              label={tr("Player rankings")}
              values={["Goals", "Assists", "Golden Boot"]}
              value={mode}
              onChange={(value) => {
                change(value);
                expand(false);
              }}
            />
          </div>
          {boot && <small>{tr("Across Europe's top five leagues")}</small>}
          {!rows ? (
            <p>{tr("Loading players…")}</p>
          ) : !rows.length ? (
            <p>{tr("No player data for this competition yet.")}</p>
          ) : (
            <>
              <div
                key={mode + index}
                className="leader-columns scroll-list"
                role="region"
                aria-label="Player rankings table"
                tabIndex={0}
                data-expanded={expanded}
              >
                {[0, 10]
                  .filter((start) => start < rows.length)
                  .map((start) => (
                    <table
                      key={start}
                      aria-label={
                        mode +
                        " rankings " +
                        (start + 1) +
                        " to " +
                        Math.min(start + 10, rows.length)
                      }
                    >
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>{tr("Player")}</th>
                          <th>{tr("Apps")}</th>
                          <th title={tr("Goals")}>G</th>
                          <th title={tr("Assists")}>A</th>
                          <th>
                            <span className="sr-only">{tr("Track")}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.slice(start, start + 10).map((p, i) => (
                          <tr
                            key={p.id + p.teamId}
                            data-followed={trackedIds.includes(p.teamId)}
                          >
                            <td>{boot ? start + i + 1 : p[field]}</td>
                            <td>
                              <div className="leader-name">
                                <ClubCrest
                                  team={
                                    clubs[p.teamId]?.[0] ?? { name: p.team }
                                  }
                                  size={22}
                                />
                                <div>
                                  {name(p)}
                                  <small>{p.team}</small>
                                </div>
                              </div>
                            </td>
                            <td>{p.apps}</td>
                            <td>
                              {mode === "Assists" ? (
                                p.goals
                              ) : (
                                <Badge>{p.goals}</Badge>
                              )}
                            </td>
                            <td>
                              {mode === "Assists" ? (
                                <Badge>{p.assists}</Badge>
                              ) : (
                                p.assists
                              )}
                            </td>
                            <td>{star(p)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
              </div>
              {rows.length > 10 && (
                <Action
                  className="pill more-leaders"
                  aria-expanded={expanded}
                  onClick={() => expand(!expanded)}
                >
                  {expanded ? "Show top 10" : "Show all " + rows.length}
                </Action>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
