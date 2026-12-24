import { read, save } from "../utils/storage.js";
import { useEffect, useState } from "react";

/**
 * Persists a UI selection under `view.<name>` in storage, falling back when invalid or unavailable.
 * @param {string} name
 * @param {unknown} fallback
 * @param {(value: unknown) => boolean} valid
 * @returns {[unknown, Function]}
 */
export function useRemembered(name, fallback, valid) {
  const key = "view." + name;
  const [value, setValue] = useState(() => {
    try {
      const saved = read(key);
      if (saved != null && valid(saved)) return saved;
    } catch {
      // Ignore damaged or unavailable browser storage.
    }
    return fallback;
  });
  useEffect(() => {
    try {
      save(key, value);
    } catch {
      // Keep navigation usable when storage is full.
    }
  }, [key, value]);
  return [value, setValue];
}
