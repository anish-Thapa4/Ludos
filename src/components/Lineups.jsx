import { CountryFlag } from "./CountryFlag.jsx";
import { PlayerFlag } from "./PlayerFlag.jsx";
import { leagues } from "../data/competitions.mjs";
import { usePlayerFeeds } from "./usePlayerFeeds.js";
import { useState } from "react";
import { Tabs } from "./Tabs.jsx";
import { date as formatDate } from "../utils/football.js";
import { Action, Badge } from "@anish-thapa4/forma";
import { ClubCrest } from "./ClubCrest.jsx";
import { tr } from "../utils/i18n.js";

// ESPN formationPlace is a tactical role number, not a row-major index.
// Order by playing line, then arrange each line from left to right.
const lines = [
  ["G", "GK"],
  ["LB", "CD-L", "CD", "CB", "CD-R", "RB"],
  ["SW", "LWB", "DM-L", "DM", "DM-R", "RWB"],
  ["CM-L", "CM-R", "CM", "M"],
  ["LM", "RM"],
  ["AM-L", "AM", "AM-R"],
  ["CF-L", "CF-R", "RCF"],
  ["LW", "LF", "F", "CF", "RF", "RW"],
];
const position = (p) => p.position?.abbreviation;
const depth = (p) => lines.findIndex((line) => line.includes(position(p)));
const side = (p) => {
  const role = position(p);
  if (role.endsWith("-L")) return -1;
  if (role.endsWith("-R")) return 1;
  if (role.startsWith("L")) return -2;
  if (role.startsWith("R")) return 2;
  return 0;
};
export function formationRows(starters, formation) {
  if (
    starters.length !== 11 ||
    !/^([1-5]-){1,4}[1-5]$/.test(formation) ||
    starters.some((p) => depth(p) < 0)
  )
    return null;
  const sizes = [1, ...formation.split("-").map(Number)];
  const sorted = starters.slice().sort((a, b) => depth(a) - depth(b));
  if (sizes.reduce((a, b) => a + b) !== 11 || depth(sorted[0]) !== 0)
    return null;
  return sizes.map((size) =>
    sorted.splice(0, size).sort((a, b) => side(a) - side(b)),
  );
}

export function squadsFor(game, summary) {
  return game.teams.flatMap((team) => {
    const squad = summary?.rosters?.find(
      (s) => String(s?.team?.id) === String(team.id),
    );
    const players = squad?.roster?.filter((p) => p?.athlete?.displayName);
    if (!players?.length) return [];
    const starters = players.filter((p) => p.starter);
    if (!starters.length) return [];
    const subs = players.filter((p) => !p.starter);
    const formation = squad.formation;
    return [
      {
        team,
        formation,
        previous: squad.previous,
        manager: squad.coach?.displayName ?? squad.manager?.displayName,
        starters,
        subs,
        rows: formationRows(starters, formation),
      },
    ];
  });
}

function Club({ squad }) {
  return (
    <div className="squad-club">
      <ClubCrest team={squad.team} size={22} />
      <div className="min-w-0 flex-1 text-left">
        <b>{squad.team.name}</b>
        {squad.previous && (
          <small className="block">{formatDate(squad.previous)}</small>
        )}
        {squad.manager && (
          <small className="block text-muted text-caption">
            {tr("Manager")} · {squad.manager}
          </small>
        )}
      </div>
      {squad.formation && (
        <a href="./learn/#positions">
          <Badge>{squad.formation}</Badge>
        </a>
      )}
    </div>
  );
}

function incidents(player, team, details) {
  const { id, displayName } = player.athlete;
  const marks = [];
  for (const g of details?.goals ?? []) {
    if (
      g.playerId
        ? String(g.playerId) === id
        : g.name === displayName && (g.team === team.id || g.kind === "OG")
    )
      marks.push([
        "⚽",
        g.kind === "OG" ? "Own goal" : g.kind === "pen" ? "Penalty" : "Goal",
        g.minute,
      ]);
  }
  for (const c of details?.cards ?? []) {
    if (
      c.playerId
        ? String(c.playerId) === id
        : c.team === team.id && c.name === displayName
    )
      marks.push([c.kind === "Red card" ? "🟥" : "🟨", c.kind, c.minute]);
  }
  for (const sub of details?.substitutions ?? []) {
    if (sub.team !== team.id) continue;
    if (sub.onId && id ? sub.onId === id : sub.name === displayName)
      marks.push(["↑", "Came on", sub.minute, sub.off]);
    if (sub.offId && id ? sub.offId === id : sub.off === displayName)
      marks.push(["↓", "Went off", sub.minute, sub.name]);
  }
  return marks;
}

function Half({ squad, away, details, select, selected }) {
  return (
    <div className="pitch-half" data-away={away}>
      {squad.rows.map((row, i) => (
        <div className="pitch-row" key={i}>
          {row.map((player) => {
            const { athlete, jersey } = player;
            const marks = incidents(player, squad.team, details);
            const active = selected?.player.athlete.id === athlete.id;
            return (
              <Action
                type="button"
                key={athlete.id}
                aria-expanded={active}
                onClick={(event) => {
                  const el = event.currentTarget;
                  const bounds = el
                    .closest(".lineup-pitch")
                    .getBoundingClientRect();
                  const box = el.getBoundingClientRect();
                  const top = box.top - bounds.top;
                  select(
                    active
                      ? null
                      : {
                          player,
                          marks,
                          style:
                            top > bounds.height / 2
                              ? { bottom: bounds.height - top + 5 }
                              : { top: top + box.height + 5 },
                        },
                  );
                }}
              >
                <b>
                  {jersey || athlete.jersey}
                  {marks.length > 0 && (
                    <i aria-hidden="true">{marks.map((m) => m[0]).join("")}</i>
                  )}
                </b>
                <span aria-hidden="true">
                  {athlete.lastName || athlete.displayName}
                </span>
                <span className="sr-only">
                  {athlete.displayName} {marks.map((m) => tr(m[1])).join(", ")}
                </span>
              </Action>
            );
          })}
        </div>
      ))}
    </div>
  );
}
function PlayerName({ athlete, available }) {
  if (athlete.nation)
    return (
      <>
        <CountryFlag code={athlete.nation} size={17} />{" "}
        <a href={athlete.profile}>{athlete.displayName}</a>
      </>
    );
  return (
    <>
      <PlayerFlag id={athlete.id} />{" "}
      {available.has(String(athlete.id)) ? (
        <a href={"./stats/?player=" + athlete.id}>{athlete.displayName}</a>
      ) : (
        athlete.displayName
      )}
    </>
  );
}

function PlayerCard({ selected, close, available }) {
  const { player, marks, style } = selected;
  return (
    <div className="player-card" style={style} role="status">
      <Action aria-label={tr("Close")} onClick={close}>
        ×
      </Action>
      <strong>
        <PlayerName athlete={player.athlete} available={available} />
      </strong>
      <small className="block">
        {[player.jersey, position(player)].filter(Boolean).join(" · ")}
      </small>
      {marks.map(([icon, label, minute, other], i) => (
        <div key={i}>
          {icon} {tr(label)} {minute} {other}
        </div>
      ))}
    </div>
  );
}

function Roster({ squad, players, details, title, available }) {
  if (!players.length) return null;
  return (
    <section className="game-panel">
      <h3>{tr(title)}</h3>
      {players.map((p) => (
        <div className="squad-player" key={p.athlete.id}>
          <b>{p.jersey || p.athlete.jersey}</b>
          <span>
            <PlayerName athlete={p.athlete} available={available} />
            {incidents(p, squad.team, details).map(
              ([icon, label, minute], i) => (
                <small key={i}>
                  {" "}
                  {icon} {tr(label)} {minute}
                </small>
              ),
            )}
          </span>
          {position(p) && (
            <a href="./learn/#positions">
              <Badge>{position(p)}</Badge>
            </a>
          )}
        </div>
      ))}
    </section>
  );
}

export function Lineups({ squads: entries, managers, date, details }) {
  const { entries: leaders } = usePlayerFeeds(
    entries[0]?.team.nation ? [] : leagues,
  );
  const available = new Set(leaders.map((p) => p.id));
  const [selected, select] = useState(null);
  const [index, choose] = useState(0);
  const squads = entries.map((squad) => {
    const played = squad.previous?.slice(0, 10) ?? date;
    return {
      ...squad,
      manager:
        squad.manager ??
        managers?.[squad.team.id]?.find(
          ([start, end]) => start <= played && played <= end,
        )?.[2],
    };
  });
  const pitch =
    (squads.length === 2 || squads[0]?.team.nation) &&
    squads.every((s) => s.rows);
  const current = squads[index] ?? squads[0];
  return (
    <section className="squad-list" aria-label={tr("Lineups")}>
      {pitch && (
        <div className="pitch-column">
          <Club squad={squads[0]} />
          <div
            className="lineup-pitch"
            data-single={squads.length === 1}
            role="group"
            aria-label={tr("Starting lineup")}
          >
            {squads.map((squad, i) => (
              <Half
                key={squad.team.id}
                squad={squad}
                away={i === 1}
                {...{ details, select, selected }}
              />
            ))}
            {selected && (
              <PlayerCard
                available={available}
                selected={selected}
                close={() => select(null)}
              />
            )}
          </div>
          {squads[1] && <Club squad={squads[1]} />}
        </div>
      )}
      <div className="bench-column">
        {squads.length > 1 && (
          <Tabs
            items={squads.map((s) => s.team.name)}
            label="Team"
            value={index}
            onChange={choose}
          />
        )}
        {!pitch && (
          <>
            <Club squad={current} />
            <Roster
              available={available}
              squad={current}
              players={current.starters}
              details={details}
              title="Starting lineup"
            />
          </>
        )}
        <Roster
          available={available}
          squad={current}
          players={current.subs}
          details={details}
          title="Substitutes"
        />
      </div>
    </section>
  );
}
