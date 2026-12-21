// These indexes are also used in saved preferences and snapshot keys. Append only.
export const codes = [
  "eng.1",
  "ger.1",
  "esp.1",
  "ita.1",
  "uefa.champions",
  "eng.fa",
  "eng.league_cup",
  "friendly.emirates_cup",
  "eng.charity",
  "ger.dfb_pokal",
  "ger.super_cup",
  "esp.copa_del_rey",
  "esp.super_cup",
  "ita.coppa_italia",
  "ita.super_cup",
  "fra.1",
  "uefa.europa",
  "uefa.europa.conf",
  "fra.coupe_de_france",
  "fra.super_cup",
];
export const competitionNames = [
  "Premier League",
  "Bundesliga",
  "La Liga",
  "Serie A",
  "Champions League",
  "FA Cup",
  "Carabao Cup",
  "Emirates Cup",
  "Community Shield",
  "DFB-Pokal",
  "German Supercup",
  "Copa del Rey",
  "Supercopa de España",
  "Coppa Italia",
  "Supercoppa Italiana",
  "Ligue 1",
  "Europa League",
  "Conference League",
  "Coupe de France",
  "Trophée des Champions",
];
export const domestic = [0, 1, 2, 3, 15];
export const european = [4, 16, 17];
export const leagues = [...domestic, ...european];
export const cups = [
  ...european,
  ...codes.map((_, i) => i).filter((i) => !leagues.includes(i)),
];
export const leagueOptions = leagues.map((id) => ({
  id,
  name: competitionNames[id],
}));
export const seasonLabel = (year) => year + "–" + String(year + 1).slice(-2);
export const seasonYears = (current) =>
  Array.from({ length: 6 }, (_, i) => current - i);
export function fileName(id, year, knockout = false) {
  const slug = competitionNames[id]
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(" ", "-");
  return (
    slug +
    (european.includes(id) && knockout ? "-knockout" : "") +
    "-" +
    seasonLabel(year).replace("–", "-") +
    ".html"
  );
}
export function titleFor(id, year, current, knockout = false) {
  const label = knockout
    ? "Bracket & Results"
    : year === current
      ? "Table, Fixtures & Results"
      : "Final Standings & Results";
  return (
    competitionNames[id] + " " + seasonLabel(year) + " " + label + " | Ludos"
  );
}
