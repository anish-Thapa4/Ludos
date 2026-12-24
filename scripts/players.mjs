import path from "node:path";
import { normalizePlayers } from "../src/utils/players.mjs";
import { atomicJSON, requestJSON, validatePlayers } from "./snapshot-io.mjs";
export async function refreshPlayers(
  codes,
  { root = ".", load = requestJSON } = {},
) {
  const results = [];
  for (const code of codes) {
    try {
      const payload = await load(
        "https://site.api.espn.com/apis/site/v2/sports/soccer/" +
          code +
          "/statistics",
        { validate: (value) => validatePlayers(normalizePlayers(value)) },
      );
      const players = validatePlayers(normalizePlayers(payload));
      atomicJSON(path.join(root, "public/players/" + code + ".json"), {
        updated: Date.now(),
        players,
      });
      results.push({ code, kind: "players", ok: true });
      console.log(`Updated players ${code}: ${players.length}`);
    } catch (error) {
      console.warn(`Keeping cached players ${code}: ${error.message}`);
      results.push({ code, kind: "players", ok: false, error: error.message });
    }
  }
  return results;
}
