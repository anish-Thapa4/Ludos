// Keep club names and crest URLs once per competition instead of once per match.
/**
 * Deduplicates club names and crest URLs into a per-competition dictionary to shrink snapshot payloads.
 */
export function pack({ games, table, ...info }) {
  const clubs = {};
  const fixtures = games.map(({ teams, ...game }) => ({
    ...game,
    teams: teams.map(({ id, name, logo, ...result }) => {
      clubs[id] ??= { name, logo };
      return { id, ...result };
    }),
  }));
  return {
    ...info,
    clubs,
    table: table?.map(({ next, ...team }) => team),
    games: fixtures,
  };
}
/**
 * Restores club names and crest URLs onto each fixture's teams from a packed snapshot dictionary.
 */
export function unpack({ clubs, games, ...info }) {
  return {
    ...info,
    games: games.map((game) => ({
      ...game,
      teams: game.teams.map((team) => ({ ...clubs[team.id], ...team })),
    })),
  };
}
