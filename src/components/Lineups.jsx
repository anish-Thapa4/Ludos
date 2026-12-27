import { Accordion, Badge } from "@anish-thapa4/forma";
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
function formationRows(starters, formation) {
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
    const subs = players.filter((p) => !p.starter);
    const formation = squad.formation;
    return [
      {
        team,
        formation,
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

function Half({ rows, away }) {
  return (
    <div className="pitch-half" data-away={away}>
      {rows.map((row, i) => (
        <div className="pitch-row" key={i}>
          {row.map(({ athlete, jersey }) => (
            <div key={athlete.id} title={athlete.displayName}>
              <b>{jersey || athlete.jersey || "–"}</b>
              <span aria-hidden="true">
                {athlete.lastName || athlete.displayName}
              </span>
              <span className="sr-only">{athlete.displayName}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Roster({ players }) {
  if (!players.length) return null;
  return (
    <section className="game-panel">
      {players.map((p) => (
        <div className="squad-player" key={p.athlete.id}>
          <b>{p.jersey || p.athlete.jersey}</b>
          <span>{p.athlete.displayName}</span>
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

export function Lineups({ squads: entries, managers, date }) {
  const squads = entries.map((squad) => ({
    ...squad,
    manager:
      squad.manager ??
      managers?.[squad.team.id]?.find(
        ([start, end]) => start <= date && date <= end,
      )?.[2],
  }));
  const pitch = squads.length === 2 && squads.every((s) => s.rows);
  return (
    <section className="squad-list" aria-label={tr("Lineups")}>
      {pitch && (
        <>
          <Club squad={squads[0]} />
          <div
            className="lineup-pitch"
            aria-label={tr("Starting lineup")}
            role="group"
          >
            <Half rows={squads[0].rows} away={false} />
            <Half rows={squads[1].rows} away />
          </div>
          <Club squad={squads[1]} />
        </>
      )}
      {squads.map((s) => (
        <div key={s.team.id}>
          {!pitch && <Club squad={s} />}
          <Accordion
            items={[
              ["Starting lineup", s.starters],
              ["Substitutes", s.subs],
            ]
              .filter(([, players]) => players.length)
              .map(([label, players]) => ({
                title: s.team.name + " · " + tr(label),
                content: <Roster players={players} />,
              }))}
          />
        </div>
      ))}
    </section>
  );
}
