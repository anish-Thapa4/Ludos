// Load just the requested competitions. Profiles and combined views need all eight.
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Action, EmptyState, Loading, Badge } from "@anish-thapa4/forma";
import { Users, Dices } from "lucide-react";
import { SearchBox } from "./SearchBox.jsx";
import { Segments } from "./Tabs.jsx";
import { Dropdown } from "./Dropdown.jsx";
import { tr } from "../utils/i18n.js";
import { simplify, matchesSearch } from "../utils/football.js";
import {
  codes,
  competitionNames,
  leagueOptions,
  leagues,
  domestic,
} from "../data/competitions.mjs";
import { useStored } from "../utils/useStored.js";
import { goldenBoot, playerRecords } from "../utils/players.mjs";
import {
  combinePlayers,
  metrics,
  playerQuiz,
  rankedPlayers,
} from "../utils/playerAnalysis.mjs";
import { PlayerRow, FeedStatus } from "./PlayerRow.jsx";
import { usePlayerFeeds } from "./usePlayerFeeds.js";
import { PlayerProfile, ClubShares } from "./PlayerProfile.jsx";
import { PlayerQuiz } from "./PlayerQuiz.jsx";
import "../styles/Players.css";

const all = -1;
const modes = [...Object.keys(metrics), "Golden Boot"].map((name) => ({
  id: name,
  name,
}));
const competitions = [...leagueOptions, { id: all, name: "All competitions" }];

function publicSelection() {
  const params = new URLSearchParams(location.search);
  const id = (key) => (/^\d+$/.test(params.get(key)) ? params.get(key) : null);
  const index = codes.indexOf(params.get("in"));
  return {
    id: id("player"),
    against: id("against"),
    index,
    squad: id("squad"),
  };
}

export default function Players({
  trackedIds = [],
  personal,
  clubs,
  setPlayerOpen,
}) {
  const [saved, setSaved] = useStored("trackedPlayers", []);
  const [link] = useState(publicSelection);
  const [selected, select] = useState(link.id);
  const [initialLink, remember] = useState(link);
  function open(id) {
    remember(null);
    select(id);
  }
  const [squad, setSquad] = useState(
    link.squad && clubs[link.squad] ? link.squad : null,
  );
  const [index, choose] = useState(squad ? all : leagues[0]);
  const [mode, change] = useState(squad ? "Goals + assists" : "Goals");
  const [minimum, setMinimum] = useState(0);
  const [scope, setScope] = useState("All Players");
  const [query, setQuery] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [limit, setLimit] = useState(20);
  const mine = scope === "My Players";
  const boot = mode === "Golden Boot";
  const roster = personal || mine;
  const combined = index === all;
  const requested = roster
    ? saved.length
      ? leagues
      : []
    : boot
      ? domestic
      : combined
        ? leagues
        : [index];
  const { feeds, entries, ready, missing, retry } = usePlayerFeeds(
    selected ? leagues : requested,
  );
  const totals = useMemo(() => combinePlayers(entries), [entries]);
  const boardReady = requested.every((i) => feeds[i]);
  const published = requested.flatMap((i) => feeds[i] ?? []);
  const savedById = saved.map((p) => {
    const actual = playerRecords(entries, p.id, p)[0];
    return actual ? { ...actual, savedId: p.id } : p;
  });
  const records = (id) =>
    playerRecords(
      entries,
      id,
      saved.find((p) => p.id === id),
    );
  const player =
    selected && (records(selected)[0] ?? saved.find((p) => p.id === selected));
  const showing = !!(selected || quiz);

  useLayoutEffect(() => {
    if (!link.squad) return;
    const url = new URL(location.href);
    url.searchParams.delete("squad");
    history.replaceState(history.state, "", url);
  }, [link]);
  useEffect(() => {
    setPlayerOpen(showing);
    return () => setPlayerOpen(false);
  }, [showing, setPlayerOpen]);

  const shared = { clubs, saved: savedById, setSaved, open };
  function playerRow(player) {
    return (
      <PlayerRow
        key={player.id + "-" + player.teamId}
        {...shared}
        {...{ player, trackedIds, mode, records }}
        rank={roster ? undefined : player.rank}
        ready={boardReady}
      />
    );
  }
  const key = simplify(query);
  const activeSquad = !roster && !boot && squad;
  const pool = activeSquad
    ? published.filter((p) => p.teamId === squad)
    : published;
  const ranking = roster
    ? savedById
    : !boardReady
      ? []
      : boot
        ? goldenBoot(
            domestic.map((i) => ({
              code: codes[i],
              name: competitionNames[i],
              players: feeds[i],
            })),
          ).map((p, i) => ({ ...p, rank: i + 1 }))
        : rankedPlayers(
            combined ? combinePlayers(pool) : pool,
            mode,
            minimum,
            combined,
          );
  const rows = ranking.filter(
    (p) =>
      (scope !== "My Clubs" || trackedIds.includes(p.teamId)) &&
      (!key ||
        simplify(p.name).includes(key) ||
        matchesSearch({ id: p.teamId, name: p.team }, key)),
  );
  const status = <FeedStatus entries={published} {...{ missing, retry }} />;
  function launchQuiz() {
    setQuiz(playerQuiz(feeds[index]));
  }
  return (
    <>
      {selected && (
        <PlayerProfile
          {...shared}
          {...{ player, entries, totals, ready, missing, retry }}
          link={initialLink}
          close={() => open(null)}
        />
      )}
      {quiz && (
        <PlayerQuiz
          key={index}
          questions={quiz}
          restart={launchQuiz}
          close={() => setQuiz(null)}
          profile={(id) => {
            setQuiz(null);
            open(id);
          }}
        />
      )}
      {personal ? (
        saved.length > 0 && (
          <section className="card p-4 mb-5 roster">
            <div className="flex items-center gap-2 mb-2">
              <h2>{tr("Your Players")}</h2>
              <Badge>{saved.length}</Badge>
              <small className="ml-auto">{tr("Season total")}</small>
            </div>
            {boardReady && status}
            <div
              className="scroll-list"
              role="region"
              aria-label={tr("Tracked players")}
              tabIndex={0}
            >
              {savedById.map(playerRow)}
            </div>
          </section>
        )
      ) : (
        <section id="players" className="card p-4 player-board">
          <div className="leader-tools">
            <h1>{tr("Players")}</h1>
            <a className="text-label" href="./learn/#comparing-players">
              {tr("Comparing players")} →
            </a>
            {!mine && !boot && !combined && feeds[index]?.length > 0 && (
              <Action className="pill player-quiz-start" onClick={launchQuiz}>
                <Dices size={16} />
                {tr("Guess the player")}
              </Action>
            )}
            <Segments
              shortTooltip
              label={tr("Players")}
              values={[
                "All Players",
                ...(trackedIds.length || scope === "My Clubs"
                  ? ["My Clubs"]
                  : []),
                "My Players",
              ]}
              value={scope}
              onChange={(value) => {
                setScope(value);
                setSquad(null);
                setLimit(20);
              }}
            />
          </div>
          {activeSquad && (
            <div className="mb-3">
              <ClubShares
                entries={boardReady ? pool : []}
                team={clubs[squad][0]}
                open={open}
              />
              <Action className="pill" onClick={() => setSquad(null)}>
                {tr("All clubs")}
              </Action>
            </div>
          )}
          <div className="leader-tools player-filters">
            <SearchBox
              label={tr("Find a player or club")}
              query={query}
              onChange={setQuery}
            />
            {!mine && !boot && (
              <Dropdown
                label="Player competition"
                value={index}
                options={competitions}
                onChange={choose}
              />
            )}
            {!mine && (
              <Dropdown
                className="player-mode"
                label="Player rankings"
                options={modes}
                value={mode}
                onChange={(value) => {
                  change(value);
                  if (value === "Golden Boot") setSquad(null);
                }}
              />
            )}
            {!mine && !boot && (
              <Dropdown
                className="player-minimum"
                label="Minimum appearances"
                value={minimum}
                options={[0, 3, 5, 10, 15, 20].map((id) => ({
                  id,
                  name: tr("Apps") + (id ? " ≥ " + id : " · " + tr("All")),
                }))}
                onChange={setMinimum}
              />
            )}
          </div>
          <div className="leader-tools">
            <div className="flex-1">
              {mine && saved.length > 0 && <b>{tr("Season total")}</b>}
              {!mine && boot && <b>{tr("Across Europe's top five leagues")}</b>}
              {!mine && mode === "G+A per game" && (
                <b>{tr("Goals plus assists per appearance")}</b>
              )}
              {boardReady && (!mine || saved.length > 0) && status}
            </div>
          </div>
          {!boardReady ? (
            <Loading label={tr("Loading players…")} />
          ) : !rows.length ? (
            <EmptyState
              icon={<Users size={24} />}
              title={tr(
                mine && !saved.length
                  ? "Star a player to add them here."
                  : key || minimum || activeSquad || scope === "My Clubs"
                    ? "No matching players."
                    : "No player data for this competition yet.",
              )}
            />
          ) : (
            <>
              <div
                key={scope + mode + index + minimum + query}
                className={
                  mine ? "roster scroll-list" : "leader-columns scroll-list"
                }
                role="region"
                aria-label={tr(scope)}
                tabIndex={0}
              >
                {rows.slice(0, limit).map(playerRow)}
              </div>
              {rows.length > limit && (
                <Action
                  className="pill mx-auto mt-3"
                  onClick={() => setLimit((n) => n + 20)}
                >
                  {tr("Show more")} · {limit}/{rows.length}
                </Action>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
