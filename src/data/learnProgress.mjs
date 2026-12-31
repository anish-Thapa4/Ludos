// Stored IDs stay stable even if a lesson title changes. Keep the lesson
// copy in the lazy Learn chunk so opening another page only loads these IDs.
export const lessonIds = [
  "match",
  "positions",
  "play",
  "restarts",
  "table",
  "finishes",
  "europe",
  "reading-trends",
  "international",
  "comparing-players",
  "predictions",
];
export const validLearn = (value) => {
  const done = Array.isArray(value?.done)
    ? [...new Set(value.done.filter((id) => lessonIds.includes(id)))]
    : [];
  const size = [14, 16, 18, 20, 22, 24, 26, 28].includes(value?.size)
    ? value.size
    : 16;
  return { done, size };
};
