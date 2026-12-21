// Keep club names and crest URLs once per competition instead of once per match.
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
export function unpack({ clubs, games, ...info }) {
  return {
    ...info,
    games: games.map((game) => ({
      ...game,
      teams: game.teams.map((team) => ({ ...clubs[team.id], ...team })),
    })),
  };
}
