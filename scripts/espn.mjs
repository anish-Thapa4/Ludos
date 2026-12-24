import { leagues } from "../src/data/competitions.mjs";
import fs from "node:fs";
import { codes, normalize } from "../src/data/normalize.mjs";
import { atomicJSON, requestJSON, validateSnapshot } from "./snapshot-io.mjs";
export { codes };
export async function get(code, year, season) {
  const url =
    "https://site.api.espn.com/apis/" +
    (year ? "site/" : "") +
    "v2/sports/soccer/" +
    code +
    (year
      ? "/scoreboard?dates=" + year + "&limit=1000"
      : "/standings" + (season ? "?season=" + season : ""));
  return requestJSON(url, {
    validate(value) {
      if (year ? !Array.isArray(value?.events) : !value?.children?.length)
        throw Error("Malformed ESPN response");
    },
  });
}
export const read = (c) => {
  try {
    return JSON.parse(fs.readFileSync("snapshots/" + c + ".json"));
  } catch {
    return null;
  }
};
export async function refresh(c, seed = false, persist = true, year) {
  const date = new Date();
  const y = year ?? date.getFullYear() - Number(date.getMonth() < 6);
  const fetchPart = (n) =>
    seed ? JSON.parse(fs.readFileSync("raw/" + c + n)) : get(c, n, y);
  const [a, b, s] = await Promise.all([
    fetchPart(y),
    fetchPart(y + 1),
    leagues.includes(codes.indexOf(c)) ? fetchPart(0) : null,
  ]);
  const previous = read(c);
  const d = validateSnapshot(normalize(c, y, a, b, s), c, y, previous);
  if (persist) {
    if (previous && previous.year !== y)
      throw Error("Use npm run refresh for safe season rollover");
    atomicJSON("snapshots/" + c + ".json", d);
  }
  return d;
}
