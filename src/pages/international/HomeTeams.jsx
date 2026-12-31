import { YourMatchday } from "../home/YourMatchday.jsx";
import { involves, nextGame } from "../../utils/matchday.mjs";
import { nationalFeeds, name, standings } from "./schedule.js";

// Feed both kinds of team into the same matchday. Keep shared game objects
// so a fixture between two followed nations only appears once.
export default function HomeTeams({ followed, ...props }) {
  const games = nationalFeeds()
    .flatMap((feed) => feed.games)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nations = followed.map((id) => {
    const matches = games.filter((game) => involves(game, id));
    const played = matches.filter((game) => game.done);
    const form = played.slice(-5).map((game) => {
      const [a, b] = game.teams;
      const diff = (a.score - b.score) * (a.id === id ? 1 : -1);
      return diff > 0 ? "W" : diff < 0 ? "L" : "D";
    });
    return {
      team: { id, nation: id, name: name(id), form, ...standings[id] },
      next: nextGame(matches, props.now),
      result: played.at(-1),
    };
  });
  return <YourMatchday {...props} nations={nations} />;
}
