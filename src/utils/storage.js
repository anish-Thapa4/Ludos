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

const listeners = new Set();
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function replace(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

window.addEventListener("storage", (event) => {
  if (event.key !== key && event.key !== null) return;
  const next = load();
  // A different tab refreshing scores must not reset open forms or timers.
  for (const field of Object.keys(next)) {
    if (
      !/^snapshot|^directory/.test(field) &&
      JSON.stringify(state[field]) === JSON.stringify(next[field])
    )
      next[field] = state[field];
  }
  replace(next);
});
export const read = (name) => state[name];
export const snapshot = () => state;

// Make multi-field restores atomic. On ordinary writes retain session-only
// changes after quota failure. Never acknowledge a failed import as durable.
export function persist(changes, durable = false) {
  const next = { ...state, ...changes };
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    for (const field of Object.keys(next))
      if (/^snapshot\d+$/.test(field)) delete next[field];
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      if (durable) return false;
    }
  }
  replace(next);
  return true;
}

export function save(name, value) {
  if (typeof value === "object" || !Object.is(state[name], value))
    persist({ [name]: value });
}
