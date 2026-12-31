import { useMemo } from "react";
import { useStored } from "../../utils/useStored.js";
import { nationCodes } from "../../data/migrate.mjs";

const empty = [];
export function useNations() {
  const [stored, save] = useStored("trackedNations", empty);
  const followed = useMemo(() => nationCodes(stored), [stored]);
  function toggle(code) {
    save((previous) => {
      const codes = nationCodes(previous);
      return codes.includes(code)
        ? codes.filter((id) => id !== code)
        : nationCodes([...codes, code]);
    });
  }
  return { followed, toggle };
}
