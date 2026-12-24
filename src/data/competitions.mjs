// Append only. The row index is used in saved preferences, routes and
// snapshot keys. Each row holds the ESPN code, full name and compact label.
const competitions = [
  ["eng.1", "Premier League", "PL"],
  ["ger.1", "Bundesliga", "Bundesliga"],
  ["esp.1", "La Liga", "La Liga"],
  ["ita.1", "Serie A", "Serie A"],
  ["uefa.champions", "Champions League", "UCL"],
  ["eng.fa", "FA Cup", "FA Cup"],
  ["eng.league_cup", "Carabao Cup", "EFL Cup"],
  ["friendly.emirates_cup", "Emirates Cup", "Emirates"],
  ["eng.charity", "Community Shield", "FA Shield"],
  ["ger.dfb_pokal", "DFB-Pokal", "DFB-Pokal"],
  ["ger.super_cup", "German Supercup", "Supercup DE"],
  ["esp.copa_del_rey", "Copa del Rey", "Copa del Rey"],
  ["esp.super_cup", "Supercopa de España", "Supercopa ES"],
  ["ita.coppa_italia", "Coppa Italia", "Coppa Italia"],
  ["ita.super_cup", "Supercoppa Italiana", "Supercoppa IT"],
  ["fra.1", "Ligue 1", "Ligue 1"],
  ["uefa.europa", "Europa League", "UEL"],
  ["uefa.europa.conf", "Conference League", "UECL"],
  ["fra.coupe_de_france", "Coupe de France", "Coupe de France"],
  ["fra.super_cup", "Trophée des Champions", "Trophée FR"],
];
export const codes = competitions.map(([code]) => code);
export const competitionNames = competitions.map(([, name]) => name);
export const shortNames = competitions.map(([, , label]) => label);

// Inferred defaults for a primary club. Explicit route or saved choices win.
export const domesticCup = { 0: 5, 1: 9, 2: 11, 3: 13, 15: 18 };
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
/**
 * Builds the static HTML filename for a competition and season slug.
 * @param id Competition index.
 * @param year Starting calendar year of the season.
 * @param [knockout] Whether to emit the European knockout-specific filename.
 */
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
/**
 * Builds the page `<title>` string for a competition view, omitting the season for the current year.
 * @param id Competition index.
 * @param year Starting calendar year of the season.
 * @param current Starting year of the active season.
 * @param [knockout]
 */
export function titleFor(id, year, current, knockout = false) {
  return (
    competitionNames[id] +
    (knockout && european.includes(id) ? " Knockout" : "") +
    (year === current ? "" : " " + seasonLabel(year)) +
    " | Ludos"
  );
}
