import { countryCode, byClub } from "./clubCountry.js";
export { countryCode };
import { coverage, europeOnly } from "./clubs.js";
import { current } from "../data/season.js";
import { tr } from "./i18n.js";

const regions = new Map();
export function countryName(code) {
  if (!code) return "";
  if (code.length !== 2) return tr(code);
  const locale = document.documentElement.lang || "en";
  if (!regions.has(locale))
    regions.set(locale, new Intl.DisplayNames(locale, { type: "region" }));
  return regions.get(locale).of(code);
}

export function clubLabel(team, league = domesticLeague(team)) {
  const country = countryName(countryCode(team));
  return country ? league + " · " + country : league;
}

export function domesticLeague(team) {
  const label = coverage(team);
  return label === europeOnly && current === 2026
    ? (byClub.get(team.id)?.league ?? label)
    : label;
}
