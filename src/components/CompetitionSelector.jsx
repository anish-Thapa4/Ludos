import { tr } from "../utils/i18n.js";
import { Dropdown } from "./Dropdown.jsx";
import { leagueOptions } from "../data/competitions.mjs";
export function CompetitionSelector({ sub, league, select }) {
  return (
    <Dropdown
      className="select card"
      label={tr("Choose a league")}
      sub={sub}
      value={league}
      onChange={select}
      options={leagueOptions.map((option) =>
        option.id === 20
          ? { ...option, name: "MLS", sub: tr("Other leagues") }
          : option,
      )}
    />
  );
}
