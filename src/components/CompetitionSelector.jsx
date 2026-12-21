import { Dropdown } from "./Dropdown.jsx";
import { leagueOptions } from "../data/competitions.mjs";
export function CompetitionSelector({ sub, league, select }) {
  return (
    <Dropdown
      className="select card"
      label="Choose a league"
      sub={sub}
      value={league}
      onChange={select}
      options={leagueOptions}
    />
  );
}
