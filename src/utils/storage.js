// Consolidate old keys only after the combined record has been written successfully.
const key = "ludos";
function load() {
  try {
    const state = JSON.parse(localStorage.getItem(key) || "{}");
    const legacy = Object.keys(localStorage).filter(
      (name) =>
        /^(ludos\.(view\..+|preferences|clubPositions|leaguePlaces|trackedClubs)|snapshot\d+)$/.test(
          name,
        ) ||
        (name === "theme" && /^[012]$/.test(localStorage.theme)),
    );
    for (const name of legacy) {
      try {
        state[name.replace(/^ludos\./, "")] ??=
          name === "ludos.leaguePlaces"
            ? localStorage[name]
            : JSON.parse(localStorage[name]);
      } catch {
        /* Skip malformed legacy entries. */
      }
    }
    if (legacy.length) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        legacy.forEach((name) => localStorage.removeItem(name));
      } catch {
        /* Keep originals when space is limited. */
      }
    }
    return state;
  } catch {
    return {};
  }
}
let state = load();
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null) state = load();
});
export const read = (name) => state[name];
export function save(name, value) {
  if (state[name] === value && typeof value !== "object") return;
  state[name] = value;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Discard replaceable feed caches before losing preferences.
    for (const field of Object.keys(state))
      if (/^snapshot\d+$/.test(field)) delete state[field];
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* Session only */
    }
  }
}
