import { PlayerFlag } from "./PlayerFlag.jsx";
// Use one row and star action in the leaderboard and the saved roster.
import { revealOnEntry } from "../utils/motion.js";
import { tr } from "../utils/i18n.js";
import { Loading, Action, Badge } from "@anish-thapa4/forma";
import { Star } from "lucide-react";
import { date } from "../utils/football.js";
import { competitionNames } from "../data/competitions.mjs";
import { competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import { metrics } from "../utils/playerAnalysis.mjs";
import { trackEvent } from "../utils/appEvents.js";
import { ClubCrest } from "./ClubCrest.jsx";
/**
 * Star toggle button persisting tracked players to storage (capped at 20).
 * @param props
 */
export function PlayerStar({ player, saved, setSaved }) {
  const existing = saved.find((v) => v.id === player.id);
  const active = !!existing;
  const full = !active && saved.length >= 20;
  return (
    <Action
      className={active ? "circle on" : "circle"}
      aria-label={tr(active ? "Unstar" : "Star") + " " + player.name}
      aria-pressed={active}
      disabled={full}
      title={full ? tr("20 players saved") : undefined}
      onClick={() => {
        const { id, name, teamId, team } = player;
        setSaved((previous) =>
          active
            ? previous.filter((v) => v.id !== (existing.savedId ?? id))
            : [...previous, { id, name, teamId, team }],
        );
        if (!active) trackEvent("player_starred");
      }}
    >
      <Star size={16} fill={active ? "currentColor" : "none"} />
    </Action>
  );
}
export function decimal(value) {
  return value == null
    ? "—"
    : value.toLocaleString(document.documentElement.lang, {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      });
}
export function Totals({ list, highlight, ready }) {
  if ((!highlight && !ready) || !list.length)
    return (
      <small className="player-missing">
        {!ready ? (
          <Loading label={tr("Loading players…")} />
        ) : (
          tr("No season data available")
        )}
      </small>
    );
  return (
    <dl className="player-totals">
      {["Apps", "Goals", "Assists"].map((label) => (
        <div key={label} data-leading={highlight === label}>
          <dt>{tr(label)}</dt>
          <dd>{list.reduce((sum, r) => sum + r[label.toLowerCase()], 0)}</dd>
        </div>
      ))}
    </dl>
  );
}
/**
 * Shared row layout for both the player leaderboard and the saved players roster.
 * @param props
 */
export function PlayerRow({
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
}) {
  return (
    <article
      ref={revealOnEntry}
      className="cursor-pointer"
      onClick={(event) => {
        if (!event.target.closest("button, a")) open(player.id);
      }}
      data-followed={!!rank && trackedIds.includes(player.teamId)}
    >
      {rank && <Badge>{rank}</Badge>}
      <ClubCrest
        team={clubs[player.teamId]?.[0] ?? { name: player.team }}
        size={rank ? 26 : 32}
      />
      <div className="min-w-0">
        <Action
          className="table-link"
          style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}
          onClick={() => open(player.id)}
        >
          <PlayerFlag id={player.id} /> {player.name}
        </Action>
        <small className="block">
          {clubs[player.teamId]?.[0]?.name ?? player.team}
        </small>
        {rank && ["Goals + assists", "G+A per game"].includes(mode) && (
          <b className="involvement">
            {tr(mode)} ·{" "}
            {mode === "Goals + assists"
              ? metrics[mode](player)
              : decimal(metrics[mode](player))}
          </b>
        )}
      </div>
      {rank ? (
        <Totals
          list={[player]}
          highlight={mode === "Golden Boot" ? "Goals" : mode}
          ready={ready}
        />
      ) : (
        <Totals list={records(player.id)} ready={ready} />
      )}
      <PlayerStar player={player} saved={saved} setSaved={setSaved} />
    </article>
  );
}
/**
 * Displays a player's combined season totals plus per-competition breakdowns and rank badges.
 * @param props
 */
export function PlayerBreakdown({ list, ready }) {
  return (
    <div className="player-breakdown">
      <strong>{tr("Season total")}</strong>
      <Totals list={list} ready={ready} />
      {ready &&
        list.map((r) => (
          <section key={r.league}>
            <div className="player-line">
              <strong>
                <a href={competitionPath(r.index, current)}>{r.league}</a>
              </strong>
              {r.apps > 0 && (
                <small>
                  {decimal(r.goals / r.apps)} {tr("Goals")}/{tr("Apps")}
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

export function FeedStatus({ missing, retry, entries }) {
  const dates = entries.map((p) => p.updated).filter(Boolean);
  return (
    <>
      <small className="player-coverage">
        {tr("ESPN leaders only. Totals may be incomplete.")}
        {dates.length > 0 && (
          <>
            {" "}
            · {tr("Updated")}{" "}
            {date(Math.min(...dates), { dateStyle: "medium" })}
          </>
        )}
      </small>
      {missing.length > 0 && (
        <div className="player-line flex-wrap" role="status">
          <small>
            {tr("Unavailable")} ·{" "}
            {missing.map((i) => competitionNames[i]).join(", ")}
          </small>
          <Action className="pill" onClick={retry}>
            {tr("Retry")}
          </Action>
        </div>
      )}
    </>
  );
}
