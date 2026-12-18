import { Dropdown } from "./Dropdown.jsx";
import { competitionNames } from "../utils/football.js";

export function LeagueFilter({ league, setLeague }) {
  return (
    <Dropdown
      className="league-filter"
      label="Filter by league"
      value={league}
      onChange={setLeague}
      options={[
        { id: "all", name: "All leagues" },
        ...competitionNames.slice(0, 5).map((name, id) => ({ name, id })),
      ]}
    />
  );
}
