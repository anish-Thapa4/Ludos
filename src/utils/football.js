import { scrollBehavior } from "./motion.js";

import { competitionNames } from "../data/competitions.mjs";
const formatPosition = (n) =>
  globalThis.document?.documentElement.lang !== "en"
    ? String(n)
    : n +
      ([, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
const date = (
  competition,
  o = { weekday: "short", month: "short", day: "numeric" },
) =>
  new Date(competition).toLocaleString(
    globalThis.document?.documentElement.lang || "en-US",
    o,
  );
export { time } from "./matchday.mjs";
const statLabels = ["#", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"];
const statDefinitions = [
  "Position in the table",
  "Matches played",
  "Won",
  "Drawn",
  "Lost",
  "Goals scored",
  "Goals conceded",
  "Goal difference (GF − GA)",
  "Points · 3 for a win, 1 for a draw",
];
/**
 * Maps a qualification or relegation zone description string to its badge accent color.
 * @param {string} [z]
 * @returns {string}
 */
const color = (z) =>
  !z
    ? "transparent"
    : /unseeded/.test(z)
      ? "#8b5cf6"
      : /seeded/.test(z)
        ? "#38bdf8"
        : /Relegation play/.test(z)
          ? "#ffa000"
          : /Releg|Elimin/.test(z)
            ? "#fa2635"
            : /Europa/.test(z)
              ? "#f97316"
              : /Conference/.test(z)
                ? "#16bc60"
                : "#367aff";
/**
 * Strips diacritics and non-alphanumeric characters for accent-insensitive search matching.
 * @param {string} text
 * @returns {string}
 */
export const simplify = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, "");
const aliases = {
  160: "PSG",
  360: "Man United Man Utd",
  382: "Man City",
  132: "Bayern München",
};
/**
 * Checks whether a team matches a search query by official name or common nickname aliases (e.g., PSG, Man Utd).
 * @param {object} team
 * @param {string} query
 * @returns {boolean}
 */
const matchesSearch = (team, query) => {
  const key = simplify(query);
  return (
    simplify(team.name).includes(key) ||
    simplify(aliases[team.id] || "").includes(key)
  );
};
const scrollToTop = () =>
  window.scrollTo({
    top: 0,
    behavior: scrollBehavior(),
  });

export {
  competitionNames,
  formatPosition,
  date,
  statLabels,
  statDefinitions,
  color,
  matchesSearch,
  scrollToTop,
};
