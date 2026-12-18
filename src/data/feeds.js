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

// Apply the same display names and match history to bundled, cached and live feeds.
export function prepareCompetition(feed) {
  if (!feed) return feed;
  const club = (team) =>
    team.id === "598" ? { ...team, name: "Union Berlin" } : team;
  const games = feed.games.map((game) => ({
    ...game,
    teams: game.teams.map(club),
  }));
  const table = feed.table?.map((team) => ({
    ...club(team),
    next: team.next && { ...team.next, teams: team.next.teams.map(club) },
    matches: games.filter((game) => game.teams.some((t) => t.id === team.id)),
  }));
  return { ...feed, games, table };
}
