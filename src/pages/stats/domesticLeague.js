import { coverage, europeOnly } from "../../utils/clubs.js";
import { current } from "../../data/season.js";

// ESPN IDs for 2026–27 clubs outside the five domestic tables.
// Keep these labels separate from the competitions Ludos can navigate to.
const leagues = {
  "Primeira Liga": [2250, 437, 1929, 2994],
  // https://www.torreense.com/futebol-profissional/equipa-principal/classificacao
  "Liga Portugal 2": [21615],
  "Süper Lig": [432, 436, 1895, 997],
  "Belgian Pro League": [570, 5807, 441, 936, 3611],
  "Ukrainian Premier League": [493],
  "Austrian Bundesliga": [4411, 2790, 3746],
  Eliteserien: [510, 2980, 987, 620],
  Eredivisie: [148, 142, 147, 140, 152, 139],
  "Czech First League": [494, 11706, 433, 7922],
  "Super League Greece": [887, 435, 1010, 443],
  "Azerbaijan Premier League": [21922],
  "Slovak First Football League": [521],
  "Nemzeti Bajnokság I": [622],
  "Scottish Premiership": [256, 262],
  "Bulgarian First League": [490, 10834],
  "Croatian Football League": [597, 489],
  "Slovenian PrvaLiga": [3362],
  "Cypriot First Division": [617, 22281],
  Ekstraklasa: [11505, 2990],
  "Israeli Premier League": [13083],
  "Armenian Premier League": [20024],
  "Swiss Super League": [7672, 3024],
  "Danish Superliga": [3101, 909, 7853, 572],
  "Serbian SuperLiga": [2290],
  "Romanian SuperLiga": [8089],
  "Kategoria Superiore": [21943],
  Allsvenskan: [20301],
  Virslīga: [19246],
  "Kazakhstan Premier League": [2528],
  "Erovnuli Liga": [20025],
  "Andorran Primera Divisió": [20703],
  "Premier League of Bosnia and Herzegovina": [20710],
  "A Lyga": [20028],
  "Gibraltar Football League": [17856],
  Veikkausliiga: [8169],
};
const byClub = new Map(
  Object.entries(leagues).flatMap(([league, ids]) =>
    ids.map((id) => [String(id), league]),
  ),
);

export function domesticLeague(team) {
  const label = coverage(team);
  return label === europeOnly && current === 2026
    ? (byClub.get(team.id) ?? label)
    : label;
}
