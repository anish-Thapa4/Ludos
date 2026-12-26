// Use one row and star action in the leaderboard and the saved roster.
import { revealOnEntry } from "../utils/motion.js";
import { tr } from "../utils/i18n.js";
import { Loading, Action, Badge } from "@anish-thapa4/forma";
import { Star } from "lucide-react";
import { save } from "../utils/storage.js";
import { trackEvent } from "../utils/appEvents.js";
import { ClubCrest } from "./ClubCrest.jsx";
/**
 * Star toggle button persisting tracked players to storage (capped at 20).
 * @param props
 */
export function PlayerStar({ player, saved, setSaved }) {
  const active = saved.some((v) => v.id === player.id);
  const full = !active && saved.length >= 20;
  return (
    <Action
      className={active ? "circle on" : "circle"}
      aria-label={(active ? "Unstar " : "Star ") + player.name}
      aria-pressed={active}
      disabled={full}
      title={full ? "20 players saved" : undefined}
      onClick={() => {
        const { id, name, teamId, team } = player;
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
function Totals({ list, highlight, ready }) {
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
          {player.name}
        </Action>
        <small className="block">{player.team}</small>
      </div>
      {rank ? (
        <Totals
          list={[player]}
          highlight={mode === "Assists" ? "Assists" : "Goals"}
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
