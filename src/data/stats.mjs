// The same compact order is stored in archives and browser snapshots.
/** @typedef {import("./types").Team} Team */
/** @param {Team} team */
export const rank = (team) => team.stats[0];
/** @param {Team} team */
export const played = (team) => team.stats[1];
/** @param {Team} team */
export const goalDifference = (team) => team.stats[7];
/** @param {Team} team */
export const points = (team) => team.stats[8];
/** @param {Team} team */
export const columns = (team) => team.stats.slice(1, 8);
/** @param {Team} team */
export const record = (team) => team.stats.slice(2, 7);
/** @param {Team} team */
export function summary(team) {
  const [played, wins, draws, losses, goalsFor, goalsAgainst] = columns(team);
  return {
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    points: points(team),
  };
}
