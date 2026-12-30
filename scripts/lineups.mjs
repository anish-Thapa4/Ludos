// Cache compact completed rosters for static hosting. One failed summary
// must never block publication or discard an earlier lineup.
import { matchDetails } from "../src/data/matchDetails.mjs";
import fs from "node:fs";
import { codes } from "../src/data/competitions.mjs";
import { summaryUrl } from "../src/data/provider.mjs";
import { atomicJSON } from "./snapshot-io.mjs";

const version = 2;
const latest = {};
function compact(squads) {
  return squads
    ?.filter((s) => s?.team?.id && s.roster?.some((p) => p?.starter))
    .map((s) => ({
      team: { id: s.team.id },
      formation: s.formation,
      roster: s.roster
        .filter((p) => p?.athlete?.displayName)
        .map(({ athlete, starter, jersey, position }) => ({
          athlete: {
            id: athlete.id,
            lastName: athlete.lastName,
            displayName: athlete.displayName,
          },
          starter: !!starter,
          jersey: jersey ?? athlete.jersey,
          position: { abbreviation: position?.abbreviation },
        })),
    }));
}

for (const code of codes) {
  const { games, year } = JSON.parse(
    fs.readFileSync("snapshots/" + code + ".json"),
  );
  const path = (id) =>
    "public/matches/" + year + "/" + code + "/" + id + ".json";
  const cache = new Map();
  for (const game of games) {
    if (!game.done || !game.eventId) continue;
    const file = path(game.eventId);
    if (fs.existsSync(file))
      cache.set(game.eventId, JSON.parse(fs.readFileSync(file)));
  }
  const pending = games
    .filter(
      (g) => g.done && g.eventId && cache.get(g.eventId)?.version !== version,
    )
    .reverse();
  let failures = 0;
  async function worker() {
    while (pending.length && failures < 6) {
      const game = pending.shift();
      try {
        const response = await fetch(summaryUrl(code, game.eventId), {
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw Error(response.status);
        const summary = await response.json();
        const teams = summary.boxscore?.teams;
        if (!game.teams.every((t) => teams?.some((s) => s.team?.id === t.id)))
          throw Error("Mismatched event");
        const { stats, substitutions, cards, goals } = matchDetails(
          summary.keyEvents,
          teams,
        );
        const record = {
          version,
          stats,
          substitutions,
          cards,
          goals,
          rosters: cache.get(game.eventId)?.rosters,
        };
        const squads = compact(summary.rosters);
        if (
          squads?.length === 2 &&
          game.teams.every((t) => squads.some((s) => s.team.id === t.id))
        )
          record.rosters = squads;
        atomicJSON(path(game.eventId), record);
        cache.set(game.eventId, record);
      } catch {
        failures++;
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
  for (const game of games) {
    for (const squad of cache.get(game.eventId)?.rosters ?? []) {
      const id = squad.team.id;
      if (
        squad.roster.filter((p) => p.starter).length !== 11 ||
        latest[id]?.date >= game.date
      )
        continue;
      latest[id] = {
        date: game.date,
        file: path(game.eventId).slice("public/".length),
      };
    }
  }
  console.log(code, cache.size, "summaries", failures, "request failures");
}
atomicJSON("public/matches/latest.json", latest);
