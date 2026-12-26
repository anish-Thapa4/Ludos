// Cache compact completed rosters for static hosting. One failed summary
// must never block publication or discard an earlier lineup.
import fs from "node:fs";
import { codes } from "../src/data/competitions.mjs";
import { summaryUrl } from "../src/data/provider.mjs";
import { atomicJSON } from "./snapshot-io.mjs";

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
  const path = `public/matches/${year}/${code}.lineups.json`;
  const cache = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path)) : {};
  const pending = games
    .filter((g) => g.done && g.eventId && !cache[g.eventId])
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
        const squads = compact((await response.json()).rosters);
        if (
          squads?.length === 2 &&
          game.teams.every((t) => squads.some((s) => s.team.id === t.id))
        )
          cache[game.eventId] = squads;
      } catch {
        failures++;
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
  atomicJSON(path, cache);
  console.log(
    code,
    Object.keys(cache).length,
    "lineups",
    failures,
    "request failures",
  );
}
