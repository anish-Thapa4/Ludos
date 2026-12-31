import { useCallback, useSyncExternalStore } from "react";
import { read, save, subscribe } from "./storage.js";

// Read the same field in pages, sheets and other windows. Read the fallback
// outside getSnapshot so a missing array does not trigger a render loop.
export function useStored(key, fallback) {
  const value = useSyncExternalStore(subscribe, () => read(key));
  const set = useCallback(
    (next) => {
      save(
        key,
        typeof next === "function" ? next(read(key) ?? fallback) : next,
      );
    },
    [key, fallback],
  );
  return [value ?? fallback, set];
}
