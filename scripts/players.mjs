import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { normalizePlayers } from "../src/utils/players.mjs";
export async function refreshPlayers(codes) {
  fs.mkdirSync("public/players", { recursive: true });
  for (const code of codes) {
    try {
      const { stdout } = await promisify(execFile)(
        "curl",
        [
          "-fsSL",
          "--max-time",
          "40",
          "https://site.api.espn.com/apis/site/v2/sports/soccer/" +
            code +
            "/statistics",
        ],
        { maxBuffer: 10000000 },
      );
      const players = normalizePlayers(JSON.parse(stdout));
      if (!players.length) throw Error("Empty feed");
      fs.writeFileSync(
        "public/players/" + code + ".json",
        JSON.stringify({ updated: Date.now(), players }),
      );
    } catch (error) {
      console.warn(
        "Keeping cached players",
        code,
        error.message.split("\n").at(-2) || error.message.slice(0, 80),
      );
    }
  }
}
