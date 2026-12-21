import fs from "node:fs";
import { createHash } from "node:crypto";
import { codes, leagues } from "../src/data/competitions.mjs";
import { pack } from "../src/data/pack.mjs";

// The route directory and a short matchday preview are shared. Full schedules
// are separate immutable resources, also served by the Vite development server.
export function catalog() {
  const files = new Map();
  function asset(name, data) {
    const source = JSON.stringify(data);
    const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
    const file = "current/" + name + "-" + hash + ".json";
    files.set(file, source);
    return file;
  }
  const feeds = codes.map((code) =>
    JSON.parse(fs.readFileSync("snapshots/" + code + ".json")),
  );
  const ids = new Set(leagues.flatMap((i) => feeds[i].table.map((t) => t.id)));
  const entries = feeds.map((feed, i) => {
    const packed = pack(feed);
    const { year, season, updated, table } = packed;
    const next = feed.games.find(
      (g) => !g.done && Date.parse(g.date) >= updated,
    );
    const until = Math.max(updated, Date.parse(next?.date) || 0) + 2 * 86400000;
    const recent = feed.games.filter((g) => g.done).slice(-6);
    const games = feed.games.filter(
      (g) => recent.includes(g) || (!g.done && Date.parse(g.date) <= until),
    );
    return {
      year,
      season,
      updated,
      table,
      games,
      members: Object.keys(packed.clubs).filter((id) => ids.has(id)),
      file: asset(codes[i], packed),
    };
  });
  return { files, directory: asset("directory", entries) };
}
