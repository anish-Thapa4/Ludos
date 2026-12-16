import { read, save } from "../utils/storage.js";
import { useEffect, useState } from "react";

// Each mounted view owns a fixed key. Validate saved selections against current data.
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
