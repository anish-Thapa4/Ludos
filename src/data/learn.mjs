// Pure logic for the Learn redesign. No DOM, no fetch.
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
];
export const lessonIndex = (id) => LESSONS.findIndex((l) => l.id === id);
export const nextLesson = (done = []) =>
  LESSONS.find((l) => !done.includes(l.id)) || null;
export const validLearn = (value) => {
  const ids = new Set(LESSONS.map((l) => l.id));
  const done = Array.isArray(value?.done)
    ? [...new Set(value.done.filter((id) => ids.has(id)))]
    : [];
  const size = [14, 16, 18, 20, 22, 24, 26, 28].includes(value?.size)
    ? value.size
    : 16;
  return { done, size };
};
// Offside position only (involvement is taught in prose). Positions are
// metres from the goal line; smaller = nearer goal. Level is onside, and
// a player behind the ball can never be offside.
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
// entries: [{kind:"lesson"|"word"|"faq", id, title, text}] -> ranked matches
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
