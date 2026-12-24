// The versioned ludos record is the only persistent source of personal settings and followed clubs.
import { migrate } from "../data/migrate.mjs";
// Consolidate old keys only after the combined record has been written successfully.
const key = "ludos";
/**
 * Loads, merges legacy `ludos.*` and `snapshot*` keys, and migrates the versioned localStorage record.
 * Deletes legacy keys only after the consolidated record is persisted successfully.
 * @returns {object}
 */
function load() {
  try {
    let state = {};
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "{}");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) state = raw;
    } catch {
      /* Legacy keys may still be intact. */
    }
    const legacy = Object.keys(localStorage).filter(
      (name) =>
        /^(ludos\.(view\..+|preferences|clubPositions|leaguePlaces|trackedClubs|primaryClub|theme|reminders|onboarded)|snapshot\d+)$/.test(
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
    const migrated = migrate(state);
    if (legacy.length || state.schemaVersion !== migrated.schemaVersion) {
      try {
        localStorage.setItem(key, JSON.stringify(migrated));
        legacy.forEach((name) => localStorage.removeItem(name));
      } catch {
        /* Keep originals when space is limited. */
      }
    }
    return migrated;
  } catch {
    return migrate({});
  }
}
let state = load();
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null) state = load();
});
export const read = (name) => state[name];
/**
 * Persists a single field into the versioned `ludos` storage record.
 * Drops replaceable feed snapshots on quota errors before giving up on user preferences.
 * @param {string} name
 * @param {unknown} value
 */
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
