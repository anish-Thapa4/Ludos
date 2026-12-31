import countries from "../data/playerCountries.json";
import { CountryFlag } from "./CountryFlag.jsx";
export function PlayerFlag({ id }) {
  const code = countries[id];
  return code ? <CountryFlag code={code} size={17} describe /> : null;
}
