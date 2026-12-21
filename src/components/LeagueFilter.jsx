import { Dropdown } from "./Dropdown.jsx";
import { leagueOptions } from "../data/competitions.mjs";

export function LeagueFilter({ league, setLeague }) {
  return (
    <Dropdown
      className="league-filter"
      label="Filter by league"
      value={league}
      onChange={setLeague}
      options={[{ id: "all", name: "All leagues" }, ...leagueOptions]}
    />
  );
}
