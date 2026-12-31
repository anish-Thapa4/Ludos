import { InternationalStats } from "./InternationalStats.jsx";
import { PlayerFlag } from "./PlayerFlag.jsx";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Action, Loading, EmptyState } from "@anish-thapa4/forma";
import { codes, competitionNames } from "../data/competitions.mjs";
import { clubPath } from "../data/routes.mjs";
import { tr } from "../utils/i18n.js";
import { simplify, matchesSearch } from "../utils/football.js";
import {
  clubShares,
  involvements,
  perApp,
  similarPlayers,
} from "../utils/playerAnalysis.mjs";
import { Dropdown } from "./Dropdown.jsx";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { SearchBox } from "./SearchBox.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import {
  PlayerStar,
  PlayerBreakdown,
  FeedStatus,
  decimal,
} from "./PlayerRow.jsx";

export function ClubShares({ entries, team, open, current }) {
  const [mode, change] = useState("Goals + assists");
  const shares = clubShares(entries, team.id, mode);
  return (
    <section className="club-shares">
      <div className="player-line flex-wrap">
        <strong>
          <a href={clubPath(team) + (current ? "" : "?profile") + "#club"}>
            {team.name}
          </a>
        </strong>
        <Dropdown
          label="Rank by"
          value={mode}
          onChange={change}
          options={["Goals + assists", "Goals", "Assists"].map((name) => ({
            id: name,
            name,
          }))}
        />
      </div>
      <small>{tr("Share of the total for listed players at this club.")}</small>
      {shares.map(({ player, count, share }) => {
        const content = (
          <>
            <span>{player.name}</span>
            <b>
              {count} ·{" "}
              {share === null
                ? "—"
                : share.toLocaleString(document.documentElement.lang, {
                    style: "percent",
                    maximumFractionDigits: 1,
                  })}
            </b>
            {share !== null && (
              <i aria-hidden="true">
                <span style={{ width: share * 100 + "%" }} />
              </i>
            )}
          </>
        );
        return player.id === current ? (
          <div key={player.id} className="share-member">
            {content}
          </div>
        ) : (
          <Action
            key={player.id}
            className="share-member"
            onClick={() => open(player.id)}
          >
            {content}
          </Action>
        );
      })}
    </section>
  );
}

function CompareTable({ player, other, open }) {
  return (
    <table className="player-pair">
      <caption className="sr-only">{tr("Compare players")}</caption>
      <thead>
        <tr>
          <th scope="col">
            {player.name}
            <small>{player.team}</small>
          </th>
          <td></td>
          <th scope="col">
            <Action className="underline" onClick={() => open(other.id)}>
              {other.name}
            </Action>
            <small>{other.team}</small>
          </th>
        </tr>
      </thead>
      <tbody>
        {[
          ["Apps", (p) => p.apps],
          ["Goals", (p) => p.goals],
          ["Assists", (p) => p.assists],
          ["Goals + assists", involvements],
          ["Goals per game", (p) => (p.apps ? p.goals / p.apps : null)],
          ["Assists per game", (p) => (p.apps ? p.assists / p.apps : null)],
          ["G+A per game", perApp],
        ].map(([label, get], i) => {
          const a = get(player),
            b = get(other);
          const cell = (x, y) => (
            <td data-leader={x != null && y != null && x > y}>
              {i < 4 ? x : decimal(x)}
            </td>
          );
          return (
            <tr key={label}>
              {cell(a, b)}
              <th scope="row">{tr(label)}</th>
              {cell(b, a)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Challenger({ player, totals, saved, choose }) {
  const [query, search] = useState("");
  const key = simplify(query);
  const similar = similarPlayers(player, totals);
  const candidates = totals.filter(
    (p) =>
      p.id !== player.id &&
      (!key ||
        simplify(p.name).includes(key) ||
        matchesSearch({ id: p.teamId, name: p.team }, key)),
  );
  const starred = new Set(saved.map((p) => p.id));
  const ranked = candidates.sort(
    (a, b) =>
      Number(starred.has(b.id)) - Number(starred.has(a.id)) ||
      involvements(b) - involvements(a),
  );
  function option(p) {
    return (
      <Action className="choice" key={p.id} onClick={() => choose(p.id)}>
        <div>
          {p.name}
          <small>
            {p.team} · {tr("G+A per game")} {decimal(perApp(p))}
          </small>
        </div>
      </Action>
    );
  }
  return (
    <section className="player-choice">
      <SearchBox
        autoFocus
        query={query}
        onChange={search}
        label="Find a player or club"
      />
      <div key={key} className="club-results">
        {!key && similar.length > 0 && (
          <>
            <h3>{tr("Similar players")}</h3>
            <small>
              {tr(
                "Closest goal and assist rates per appearance, with at least three appearances.",
              )}
            </small>
            {similar.map(option)}
          </>
        )}
        <h3>{tr("Compare players")}</h3>
        {ranked.length === 0 && <small>{tr("No matching players.")}</small>}
        {ranked.slice(0, 20).map(option)}
      </div>
    </section>
  );
}

function ProfileBody({
  player,
  entries,
  totals,
  clubs,
  saved,
  setSaved,
  open,
  link,
}) {
  const [against, select] = useState(link?.against);
  const [index, setIndex] = useState(link?.index ?? -1);
  const [choosing, search] = useState(false);
  const anchor = useRef();
  const team = clubs[player.teamId]?.[0];
  const rows = entries.filter((p) => p.id === player.id);
  const total = totals.find((p) => p.id === player.id);
  const peer = against !== player.id && totals.find((p) => p.id === against);
  const theirs = entries.filter((p) => p.id === peer?.id);
  const common = rows.filter((p) => theirs.some((x) => x.index === p.index));
  const scope = common.find((p) => p.index === index);
  const path =
    "stats/?player=" +
    player.id +
    (peer ? "&against=" + peer.id + (scope ? "&in=" + codes[index] : "") : "");
  useEffect(() => {
    // Keep the active public comparison on reload. Dialog restores the
    // pre-profile URL on dismissal. The share button uses the clean Stats path.
    const url = new URL(location.href);
    url.search = new URL(path, document.baseURI).search;
    history.replaceState(history.state, "", url);
  }, [path]);
  useLayoutEffect(() => {
    if (!choosing) {
      anchor.current?.focus({ preventScroll: true });
      anchor.current?.closest("dialog")?.scrollTo(0, 0);
    }
  }, [player.id, against, choosing]);

  return (
    <section className="player-profile" ref={anchor} tabIndex={-1}>
      <div className="player-line player-club">
        <ClubCrest size={32} team={team ?? { name: player.team }} />
        <strong>
          <PlayerFlag id={player.id} /> {player.name} ·{" "}
          {team ? (
            <a href={clubPath(team) + "#club"}>{team.name}</a>
          ) : (
            player.team
          )}
        </strong>
        <PlayerStar {...{ player, saved, setSaved }} />
      </div>
      <div className="player-line flex-wrap mt-3">
        {total && totals.length > 1 && (
          <Action className="pill on" onClick={() => search(!choosing)}>
            {tr(
              choosing ? "Cancel" : peer ? "Change player" : "Compare players",
            )}
          </Action>
        )}
        {!choosing && peer && (
          <Action className="pill" onClick={() => select(null)}>
            {tr("End comparison")}
          </Action>
        )}
        {!choosing && total && <Share pageType="player" path={path} />}
      </div>
      {against && !peer && (
        <small role="status">{tr("No season data available")}</small>
      )}
      {choosing ? (
        <Challenger
          player={total}
          {...{ totals, saved }}
          choose={(id) => {
            select(id);
            setIndex(-1);
            search(false);
          }}
        />
      ) : peer && total ? (
        <>
          {common.length > 0 && (
            <Dropdown
              label="Player competition"
              value={scope?.index ?? -1}
              onChange={setIndex}
              options={[
                { id: -1, name: "All competitions" },
                ...common.map((p) => ({
                  id: p.index,
                  name: competitionNames[p.index],
                })),
              ]}
            />
          )}
          <CompareTable
            player={scope ?? total}
            other={scope ? theirs.find((p) => p.index === index) : peer}
            open={open}
          />
          {!scope &&
            [rows, theirs].map((list) => (
              <small key={list[0].id}>
                {list[0].name} · {list.map((p) => p.league).join(", ")}
              </small>
            ))}
        </>
      ) : (
        <>
          <PlayerBreakdown list={rows} ready />
          <InternationalStats id={player.id} />
          {team && rows.length > 0 && (
            <ClubShares {...{ entries, team, open }} current={player.id} />
          )}
        </>
      )}
    </section>
  );
}

export function PlayerProfile({
  player,
  ready,
  missing,
  retry,
  close,
  entries,
  ...props
}) {
  return (
    <Sheet title={player?.name ?? "Player"} close={close}>
      {!ready ? (
        <Loading label={tr("Loading players…")} />
      ) : (
        <>
          {player ? (
            <ProfileBody key={player.id} {...{ player, entries, ...props }} />
          ) : (
            <EmptyState title={tr("No season data available")} />
          )}
          <FeedStatus {...{ missing, retry, entries }} />
        </>
      )}
    </Sheet>
  );
}
