import { Dropdown } from "./Dropdown.jsx";
import { competitionNames } from "../utils/football.js";
export function CompetitionSelector({ sub, league, select }) {
  return (
    <Dropdown
      className="select card"
      label="Choose a league"
      sub={sub}
      value={league}
      onChange={select}
      options={competitionNames.slice(0, 5).map((name, id) => ({ name, id }))}
    />
  );
}
