import { useEffect, useState } from "react";
import { Action, Loading, EmptyState } from "@anish-thapa4/forma";
import worldProfiles from "../../data/worldProfiles.json";
import { isWorld } from "./editions.js";
import {
  formationRows,
  Lineups as ClubLineups,
} from "../../components/Lineups.jsx";
import "../../styles/GameDetails.css";
import profiles from "../../data/internationalProfiles.json";
import { CountryFlag } from "../../components/CountryFlag.jsx";
import { SearchBox } from "../../components/SearchBox.jsx";
import { tr } from "../../utils/i18n.js";
import { date, simplify } from "../../utils/football.js";
import { sides } from "./names.js";
const files = import.meta.glob("./lineups/*.json", { import: "default" });
const positions = {
  GOALKEEPER: "Goalkeeper",
  DEFENDER: "Defender",
  MIDFIELDER: "Midfielder",
  FORWARD: "Forward",
};
function useLineups(edition) {
  const [data, set] = useState(null);
  useEffect(() => {
    let active = true;
    const load = files["./lineups/" + edition + ".json"];
    if (!load) {
      set(false);
      return;
    }
    load()
      .then((value) => {
        if (active) set(value);
      })
      .catch(() => {
        if (active) set(false);
      });
    return () => {
      active = false;
    };
  }, [edition]);
  return data;
}

function Pending({ data }) {
  return data === null ? (
    <Loading label={tr("Loading players…")} />
  ) : (
    <EmptyState title={tr("Lineups unavailable")} />
  );
}
const role = {
  GOALKEEPER: "GK",
  DEFENDER: "DF",
  MIDFIELDER: "MF",
  FORWARD: "FW",
};
const profileIds = new Map(
  Object.entries(profiles).map(([espn, row]) => [row.id, espn]),
);
export function Lineups({ game, edition, name, fixedTeam }) {
  const data = useLineups(edition);
  const teamSheets = data?.matches?.[game.id];
  if (!teamSheets) return <Pending data={data} />;
  const squads = sides(game).flatMap((code, i) => {
    if (fixedTeam != null && fixedTeam !== i) return [];
    const [shape, manager, formation] = data.shapes?.[game.id]?.[i] ?? [];
    const players = teamSheets[i].map(
      ([id, jersey, position, starter, abbreviation]) => {
        const displayName = data.players[id];
        return {
          starter,
          jersey,
          position: { abbreviation: abbreviation || role[position] },
          athlete: {
            id,
            displayName,
            lastName: displayName.split(" ").at(-1),
            nation: code,
            profile:
              "./international/?edition=" +
              edition +
              "&team=" +
              code +
              "&person=" +
              id,
          },
        };
      },
    );
    const starters = players.filter((p) => p.starter);
    return [
      {
        team: { id: code, name: name(code), nation: code },
        manager,
        starters,
        subs: players.filter((p) => !p.starter),
        rows:
          shape?.map((row) => row.map((index) => starters[index])) ??
          formationRows(starters, formation),
        formation:
          formation ??
          shape
            ?.slice(1)
            .map((row) => row.length)
            .join("-"),
      },
    ];
  });
  const events = (game.events ?? []).map((e) => ({
    ...e,
    name: e.player,
    minute: e.minute + (e.added ? "+" + e.added : "") + "′",
    kind:
      e.kind === "OWN"
        ? "OG"
        : e.kind === "PENALTY"
          ? "pen"
          : e.type === "redCards"
            ? "Red card"
            : "",
  }));
  const details = {
    goals: events.filter((e) => e.type === "scorers"),
    cards: events.filter((e) => e.type === "redCards"),
  };
  return (
    <div className="international-lineups">
      <ClubLineups
        key={game.id + "-" + fixedTeam}
        squads={squads}
        date={game.date.slice(0, 10)}
        details={details}
      />
      {!isWorld(edition) && (
        <small>
          {tr("Formations are estimated from UEFA starting positions.")}
        </small>
      )}
    </div>
  );
}
export function Squad({ games, nation, edition, name, person }) {
  const data = useLineups(edition);
  const [query, search] = useState("");
  const [selected, choose] = useState(person ?? "");
  if (!data) return <Pending data={data} />;
  const players = new Map();
  for (const g of games) {
    const entries = data.matches[g.id]?.[sides(g).indexOf(nation)] ?? [];
    for (const [id, , position, start] of entries) {
      const row = players.get(id) ?? {
        id,
        player: data.players[id],
        position,
        starts: 0,
        goals: 0,
        games: [],
      };
      row.starts += Number(start);
      row.goals +=
        g.events?.filter(
          (e) =>
            String(e.playerId) === id &&
            e.type === "scorers" &&
            e.kind !== "OWN",
        ).length ?? 0;
      row.games.push({ g, start });
      players.set(id, row);
    }
  }
  const active = players.get(selected);
  const clubId = isWorld(edition)
    ? worldProfiles[selected]
      ? selected
      : null
    : profileIds.get(selected);
  if (active)
    return (
      <>
        <Action className="pill" onClick={() => choose("")}>
          ← {tr("Players")}
        </Action>
        <h3>
          <CountryFlag code={nation} /> {active.player}
        </h3>
        <small>
          {tr(positions[active.position] ?? "Player")} · {active.starts}{" "}
          {tr("Starts")} · {active.goals} {tr("Goals")}
        </small>
        {clubId && (
          <a className="nation-link" href={"./stats/?player=" + clubId}>
            {tr("Club football")} · {tr("Stats")} →
          </a>
        )}
        {active.games.map(({ g, start }) => (
          <a
            key={g.id}
            className="nation-link"
            href={"./international/?edition=" + edition + "&game=" + g.id}
          >
            <CountryFlag code={sides(g).find((id) => id !== nation)} />
            {name(sides(g).find((id) => id !== nation))} ·{" "}
            {date(g.date, { day: "numeric", month: "short", year: "numeric" })}{" "}
            · {tr(start ? "Starting XI" : "Bench")}
          </a>
        ))}
      </>
    );
  const rows = [...players.values()]
    .filter((p) => simplify(p.player).includes(simplify(query)))
    .sort(
      (a, b) =>
        b.goals - a.goals ||
        b.starts - a.starts ||
        a.player.localeCompare(b.player),
    );
  return (
    <>
      <SearchBox query={query} onChange={search} label="Players" />
      <small>
        {tr("Starts")} · {tr("Goals")}
      </small>
      {rows.map((row) => (
        <Action
          key={row.id}
          className="intl-person"
          onClick={() => choose(row.id)}
        >
          <CountryFlag code={nation} size={18} />
          <span>{row.player}</span>
          <small>
            {row.starts} · {row.goals}
          </small>
        </Action>
      ))}
      {!rows.length && <EmptyState title={tr("No matching players.")} />}
    </>
  );
}
