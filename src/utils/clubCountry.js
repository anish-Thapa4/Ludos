// ESPN IDs for 2026–27 clubs outside the five domestic tables.
// Keep these labels separate from the competitions Ludos can navigate to.
// League-phase rosters on UEFA.com for the Champions League, Europa
// League and Conference League list the national associations.
// https://www.uefa.com/uefachampionsleague/clubs/
// https://www.uefa.com/uefaeuropaleague/clubs/
// https://www.uefa.com/uefaconferenceleague/clubs/
const leagues = [
  [
    "Major League Soccer",
    "US",
    [
      18986, 20232, 189, 182, 21300, 10739, 183, 12011, 18267, 190, 17606,
      18418, 193, 185, 21812, 191, 6077, 18966, 9723, 9726, 4771, 17362, 187,
      184, 22529, 20906, 186,
    ],
  ],
  ["Major League Soccer", "CA", [7318, 9720, 9727]],
  ["Primeira Liga", "PT", [2250, 437, 1929, 2994]],
  // https://www.torreense.com/futebol-profissional/equipa-principal/classificacao
  ["Liga Portugal 2", "PT", [21615]],
  ["Süper Lig", "TR", [432, 436, 1895, 997]],
  ["Belgian Pro League", "BE", [570, 5807, 441, 936, 3611]],
  ["Ukrainian Premier League", "UA", [493]],
  ["Austrian Bundesliga", "AT", [4411, 2790, 3746]],
  ["Eliteserien", "NO", [510, 2980, 987, 620]],
  ["Eredivisie", "NL", [148, 142, 147, 140, 152, 139]],
  ["Czech First League", "CZ", [494, 11706, 433, 7922]],
  ["Super League Greece", "GR", [887, 435, 1010, 443]],
  ["Azerbaijan Premier League", "AZ", [21922]],
  ["Slovak First Football League", "SK", [521]],
  ["Nemzeti Bajnokság I", "HU", [622]],
  ["Scottish Premiership", "Scotland", [256, 262]],
  ["Bulgarian First League", "BG", [490, 10834]],
  ["Croatian Football League", "HR", [597, 489]],
  ["Slovenian PrvaLiga", "SI", [3362]],
  ["Cypriot First Division", "CY", [617, 22281]],
  ["Ekstraklasa", "PL", [11505, 2990]],
  ["Israeli Premier League", "IL", [13083]],
  ["Armenian Premier League", "AM", [20024]],
  ["Swiss Super League", "CH", [7672, 3024]],
  ["Danish Superliga", "DK", [3101, 909, 7853, 572]],
  ["Serbian SuperLiga", "RS", [2290]],
  ["Romanian SuperLiga", "RO", [8089]],
  ["Kategoria Superiore", "AL", [21943]],
  ["Allsvenskan", "SE", [20301]],
  ["Virslīga", "LV", [19246]],
  ["Kazakhstan Premier League", "KZ", [2528]],
  ["Erovnuli Liga", "GE", [20025]],
  ["Andorran Primera Divisió", "AD", [20703]],
  ["Premier League of Bosnia and Herzegovina", "BA", [20710]],
  ["A Lyga", "LT", [20028]],
  ["Gibraltar Football League", "GI", [17856]],
  ["Veikkausliiga", "FI", [8169]],
];
export const byClub = new Map(
  leagues.flatMap(([league, country, ids]) =>
    ids.map((id) => [String(id), { league, country }]),
  ),
);

const domesticCountry = { 0: "England", 1: "DE", 2: "ES", 3: "IT", 15: "FR" };
// Match feeds can omit the league index carried on directory entries.
const domesticIds = new Map(
  [
    [
      "0",
      [
        359, 382, 331, 364, 357, 337, 362, 361, 306, 363, 349, 367, 393, 368,
        388, 366, 370, 384, 373, 360,
      ],
    ],
    [
      "1",
      [
        131, 126, 124, 132, 11420, 3841, 10388, 125, 7911, 137, 122, 2950, 134,
        127, 3307, 133, 598, 268,
      ],
    ],
    [
      "2",
      [
        83, 86, 1068, 244, 243, 93, 102, 89, 96, 88, 101, 87, 90, 97, 94, 2922,
        85, 1538, 3751, 99,
      ],
    ],
    [
      "3",
      [
        112, 110, 103, 104, 2572, 111, 4057, 107, 105, 114, 239, 4007, 2925,
        3263, 3997, 113, 109, 118, 17530, 115,
      ],
    ],
    [
      "15",
      [
        160, 176, 6851, 167, 174, 169, 166, 273, 6997, 175, 2502, 179, 2697,
        170, 180, 172, 7868, 3236,
      ],
    ],
  ].flatMap(([index, ids]) =>
    ids.map((id) => [String(id), domesticCountry[index]]),
  ),
);
// Label the club's home country separately from the league that hosts it.
// https://billetterie.asmonaco.com/fr/stade-louis-II/presentation
export function countryCode(team) {
  if (team.id === "174") return "MC";
  return (
    domesticCountry[team.leagueIndex] ??
    byClub.get(team.id)?.country ??
    domesticIds.get(team.id)
  );
}
