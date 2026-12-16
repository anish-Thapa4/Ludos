import { scrollBehavior } from "./motion.js";

const competitionNames = [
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
];
const formatPosition = (n) =>
  n + ([, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
const date = (
  competition,
  o = { weekday: "short", month: "short", day: "numeric" },
) => new Date(competition).toLocaleString("en-US", o);
const time = (competition, hour12 = false) =>
  new Date(competition).toLocaleTimeString(hour12 ? "en-US" : "en-GB", {
    hour12,
    hour: hour12 ? "numeric" : "2-digit",
    minute: "2-digit",
  });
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
const matchesSearch = (team, query) =>
    team.name.toLowerCase().includes(query.trim().toLowerCase()),
  scrollToTop = () =>
    window.scrollTo({
      top: 0,
      behavior: scrollBehavior(),
    });

export {
  competitionNames,
  formatPosition,
  date,
  time,
  statLabels,
  statDefinitions,
  color,
  matchesSearch,
  scrollToTop,
};
