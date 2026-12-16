import { useEffect, useState } from "react";

// Each mounted view owns a fixed key. Validate saved selections against current data.
export function useRemembered(name, fallback, valid) {
  const key = "ludos.view." + name;
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved != null && valid(saved)) return saved;
    } catch {
      // Ignore damaged or unavailable browser storage.
    }
    return fallback;
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep navigation usable when storage is full.
    }
  }, [key, value]);
  return [value, setValue];
}
