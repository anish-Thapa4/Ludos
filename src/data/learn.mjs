// Lesson order, completion and handbook search are independent of the reader UI.
export const LESSONS = [
  {
    id: "match",
    title: "How a match works",
    outcome: "Follow 90 minutes from kick-off to full-time",
    minutes: 2,
    words: ["possession", "added time", "substitution"],
  },
  {
    id: "positions",
    title: "Positions & formations",
    outcome: "Read a 4–3–3 and know every player's job",
    minutes: 3,
    words: ["formation", "full-back", "holding midfielder", "winger"],
  },
  {
    id: "play",
    title: "Reading the play",
    outcome: "Spot overlaps, presses and counter-attacks",
    minutes: 2,
    words: ["overlap", "press", "counter-attack"],
  },
  {
    id: "restarts",
    title: "Restarts, fouls & offside",
    outcome: "Know why play stopped and who restarts it",
    minutes: 3,
    words: ["offside", "corner", "goal kick", "indirect free kick"],
  },
  {
    id: "table",
    title: "Score → points → table",
    outcome: "Read any table row and say what a result changes",
    minutes: 3,
    words: ["goal difference", "form", "points"],
  },
  {
    id: "finishes",
    title: "Where each finish leads",
    outcome: "See what Europe, play-offs and relegation mean",
    minutes: 2,
    words: ["relegation", "play-off", "qualification"],
  },
  {
    id: "europe",
    title: "Europe & cups",
    outcome: "Follow the league phase, knockouts and cup ties",
    minutes: 2,
    words: ["league phase", "aggregate", "knockout"],
  },
  {
    id: "reading-trends",
    title: "Reading the charts",
    outcome: "Tell a winning run from a rise in the table",
    minutes: 3,
    words: ["points per match", "clean sheet", "trend", "PPG", "form change"],
  },
  {
    id: "international",
    title: "Nations League & EURO",
    outcome: "Follow a national team from the group draw to a knockout tie",
    minutes: 3,
    words: [
      "national team",
      "group stage",
      "promotion",
      "qualifiers",
      "penalty shootout",
    ],
  },
  {
    id: "comparing-players",
    title: "Comparing players",
    outcome: "Compare scoring rates with different appearances",
    minutes: 2,
    words: ["goal involvement", "assist", "G+A", "sample size"],
  },
  {
    id: "predictions",
    title: "Scoring your predictions",
    outcome: "Understand exact scores, outcomes and your reports",
    minutes: 2,
    words: ["confidence", "accuracy", "prediction bias", "simulation"],
  },
];
export { validLearn } from "./learnProgress.mjs";
export const nextLesson = (done = []) =>
  LESSONS.find((l) => !done.includes(l.id)) || null;
/**
 * Evaluates offside position only using distances in metres from the goal line (smaller means nearer goal).
 * A player behind the ball or level with the second-last opponent is onside.
 * @param attacker Attacker distance from the goal line.
 * @param secondLast Second-last opponent distance from the goal line.
 * @param ball Ball distance from the goal line.
 */
export function offsideVerdict(attacker, secondLast, ball) {
  if (attacker >= ball)
    return { offside: false, text: "Behind the ball — onside." };
  if (attacker > secondLast)
    return {
      offside: false,
      text: "Behind the second-last opponent — onside.",
    };
  if (attacker === secondLast)
    return {
      offside: false,
      text: "Level with the second-last opponent — onside.",
    };
  return {
    offside: true,
    text: "Nearer the goal than the ball and the second-last opponent — offside position.",
  };
}
const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
/**
 * Ranks up to eight matching lessons, glossary words, or FAQ entries by title/text relevance.
 * Ignores queries shorter than two characters after accent stripping.
 * @param query
 * @param entries Search items with `kind`, `id`, `title`, and optional `text`.
 */
export function searchLearn(query, entries) {
  const q = norm(query).trim();
  if (q.length < 2) return [];
  return entries
    .map((e) => {
      const title = norm(e.title),
        text = norm(e.text || "");
      const score =
        title === q
          ? 0
          : title.startsWith(q)
            ? 1
            : title.includes(q)
              ? 2
              : text.includes(q)
                ? 3
                : -1;
      return { ...e, score };
    })
    .filter((e) => e.score >= 0)
    .sort((a, b) => a.score - b.score || a.title.localeCompare(b.title))
    .slice(0, 8);
}

export const questions = [
  [
    "Why does the clock go past 90?",
    "Each half lasts 45 minutes. The referee adds time for delays such as injuries and substitutions. A goal at 90+3′ came three minutes into second-half stoppage time.",
  ],
  [
    "What do yellow and red cards mean?",
    "Yellow is a caution. A second yellow in the same match or a straight red sends a player off. A team that loses a player on the pitch this way plays short.",
  ],
  [
    "Why is a win worth 3 points, not 2?",
    "To reward attacking. With 3 for a win and 1 for a draw, chasing a late winner is worth the risk — two draws earn less than a win and a loss.",
  ],
  [
    "Where do I go deeper?",
    "Each lesson above covers one idea. For the full rulebook, the official Laws of the Game are linked below — start with Law 11 (offside) and Law 12 (fouls).",
  ],
];
