import league from "./nations-2027.json";
import euro from "./euro-2028.json";
import { local, sides } from "./names.js";

import world from "./worldSchedule.json";
const teams = { ...world.teams, ...euro.teams, ...league.teams };
export const name = (id) => local(teams[id]);
export const standings = {
  ...world.standings,
  ...Object.fromEntries(
    Object.entries(league.groups).flatMap(([group, rows]) =>
      rows.map(([id, , , , , , , points], index) => [
        id,
        { edition: "nations-2027", group, points, rank: index + 1 },
      ]),
    ),
  ),
};
export const rounds = league.rounds;
export const schedule = [
  ...world.games.map((game) => ({
    ...game,
    competition:
      game.edition === "world-2026" ? "World Cup" : "World Cup qualifiers",
  })),
  ...league.games.map((game) => ({
    ...game,
    competition: "Nations League",
    edition: "nations-2027",
  })),
  ...euro.games.map((game) => ({
    ...game,
    competition: "EURO 2028",
    edition: "euro-2028",
  })),
].sort((a, b) => a.date.localeCompare(b.date));

export function nationalFeeds() {
  return ["nations-2027", "euro-2028", "world-2026", "qualifiers-2026"].map(
    (code, i) => ({
      code,
      year: 2026,
      games: schedule
        .filter((game) =>
          code === "qualifiers-2026"
            ? game.edition.startsWith("qual-")
            : game.edition === code,
        )
        .map((game) => ({
          national: game,
          eventId: game.id,
          competition: game.competition,
          competitionIndex: -3 - i,
          round: game.group ?? game.stage,
          venue: game.venue,
          date: game.date.length === 10 ? game.date + "T12:00:00" : game.date,
          timeTBD: game.date.length === 10,
          done: Boolean(game.result),
          state: game.result ? "final" : "scheduled",
          teams: sides(game).map((id, j) => ({
            id,
            nation: id,
            name: name(id),
            win:
              (game.pen ?? game.result)?.[j] >
              (game.pen ?? game.result)?.[1 - j],
            score: game.result?.[j],
            pens: game.pen?.[j],
          })),
        })),
    }),
  );
}
