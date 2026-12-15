import { codes, normalize } from "./normalize.mjs";
const files = import.meta.glob("../../snapshots/*.json", {
  eager: true,
  import: "default",
});
export const initial = codes.map(
  (c) => files["../../snapshots/" + c + ".json"],
);
export const local = import.meta.env.DEV;
export async function update(i) {
  const c = codes[i];
  if (local) {
    const r = await fetch("/api/update/" + c);
    if (!r.ok) throw Error();
    return r.json();
  }
  const y = new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
  const get = async (year) =>
    (
      await fetch(
        "https://site.api.espn.com/apis/" +
          (year ? "site/" : "") +
          "v2/sports/soccer/" +
          c +
          (year ? "/scoreboard?dates=" + year + "&limit=1000" : "/standings"),
        { signal: AbortSignal.timeout(30000) },
      )
    ).json();
  return normalize(
    c,
    y,
    ...(await Promise.all([get(y), get(y + 1), i < 5 ? get(0) : null])),
  );
}
