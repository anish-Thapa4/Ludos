import { Users as EmptyIcon } from "lucide-react";
// Choose player feeds and preserve the selected player across filters.
import { SearchBox } from "./SearchBox.jsx";
import { simplify } from "../utils/football.js";
import { Segments } from "./Tabs.jsx";
import { tr } from "../utils/i18n.js";
import { EmptyState, Loading, Badge } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { useState, useEffect } from "react";
import {
  codes,
  competitionNames,
  leagues,
  domestic,
} from "../data/competitions.mjs";
import { fetchPlayers } from "../data/feeds.js";
import { read } from "../utils/storage.js";
import "../styles/Players.css";
import { goldenBoot, playerRecords } from "../utils/players.mjs";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { PlayerRow, PlayerStar, PlayerBreakdown } from "./PlayerRow.jsx";

/**
 * Lazily fetches and caches player leaderboard JSON feeds for the requested competition indices.
 * @param ids
 */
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

/**
 * Builds the sorted leaderboard for a single competition or the cross-league domestic Golden Boot table.
 * @param feeds
 * @param index
 * @param field
 * @param boot
 */
function leaderboard(feeds, index, field, boot) {
  if (!boot)
    return feeds[index]
      ?.filter((player) => player[field])
      .sort((a, b) => a[field] - b[field]);
  if (!domestic.every((i) => feeds[i])) return null;
  return goldenBoot(
    domestic.map((i) => ({
      code: codes[i],
      name: competitionNames[i],
      players: feeds[i],
    })),
  ).map((player, i) => ({ ...player, bootRank: i + 1 }));
}

/**
 * Selects only the competition feeds needed for the current view (all eight only for shared profiles or non-empty rosters).
 * @param selected
 * @param roster
 * @param saved
 * @param boot
 * @param index
 */
function requiredLeagues(selected, roster, saved, boot, index) {
  if (selected || (roster && saved.length)) return leagues;
  if (roster) return [];
  return boot ? domestic : [index];
}
/**
 * Player leaderboard and saved-player roster, supporting cross-league Golden Boot rankings and `?player=` deep links.
 * @param props
 */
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

  const [index, choose] = useState(leagues[0]);
  const [mode, change] = useState("Goals");
  const [scope, setScope] = useState("All Players");
  const [query, setQuery] = useState("");
  const mine = scope === "My Players";
  const boot = mode === "Golden Boot";
  const roster = personal || mine;
  const feeds = useFeeds(requiredLeagues(selected, roster, saved, boot, index));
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

  function playerRow(player, rank) {
    return (
      <PlayerRow
        key={player.id + "-" + player.teamId}
        {...{
          player,
          rank,
          trackedIds,
          clubs,
          open,
          mode,
          records,
          ready,
          saved,
          setSaved,
        }}
      />
    );
  }
  const field = mode.toLowerCase() + "Rank";
  const ranking = roster ? saved : leaderboard(feeds, index, field, boot);
  const key = simplify(query);
  const rows = key
    ? ranking?.filter(
        (p) => simplify(p.name).includes(key) || simplify(p.team).includes(key),
      )
    : ranking?.slice(0, 20);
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
            <PlayerStar {...{ player, saved, setSaved }} />
            <Share
              pageType="player"
              path={
                location.pathname.slice(
                  new URL(document.baseURI).pathname.length,
                ) +
                "?player=" +
                (records(player.id)[0]?.id ?? player.id)
              }
            />
          </div>
          <PlayerBreakdown list={records(player.id)} ready={ready} />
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
              {saved.map((p) => playerRow(p))}
            </div>
          </section>
        )
      ) : (
        <section id="players" className="card p-4 player-board">
          <div className="leader-tools">
            <h1>{tr("Players")}</h1>
            <Segments
              shortTooltip
              label={tr("Players")}
              values={["All Players", "My Players"]}
              value={scope}
              onChange={setScope}
            />
          </div>
          <div className="leader-tools player-filters">
            <SearchBox
              label={tr("Find a player or club")}
              query={query}
              onChange={setQuery}
            />
            {!mine && !boot && (
              <Dropdown
                label={tr("Player competition")}
                value={index}
                options={leagues.map((id) => ({
                  id,
                  name: competitionNames[id],
                }))}
                onChange={choose}
              />
            )}
            {!mine && (
              <Segments
                shortTooltip
                label={tr("Player rankings")}
                values={["Goals", "Assists", "Golden Boot"]}
                value={mode}
                onChange={change}
              />
            )}
          </div>
          {mine && saved.length > 0 && <small>{tr("Season total")}</small>}
          {!mine && boot && (
            <small>{tr("Across Europe's top five leagues")}</small>
          )}
          {!rows ? (
            <Loading label={tr("Loading players…")} />
          ) : !rows.length ? (
            <EmptyState
              icon={<EmptyIcon size={24} />}
              title={tr(
                mine && !saved.length
                  ? "Star a player to add them here."
                  : key
                    ? "No matching players."
                    : "No player data for this competition yet.",
              )}
            />
          ) : (
            <div
              key={scope + mode + index}
              className={
                mine ? "roster scroll-list" : "leader-columns scroll-list"
              }
              role="region"
              aria-label={tr(scope)}
              tabIndex={0}
            >
              {rows.map((p) =>
                playerRow(p, mine ? undefined : boot ? p.bootRank : p[field]),
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
