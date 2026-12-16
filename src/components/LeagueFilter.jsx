import { useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { competitionNames } from "../utils/football.js";
import { usePresence } from "../utils/motion.js";
import { Sheet } from "./Sheet.jsx";
import { PickerOption } from "./PickerOption.jsx";

// Keep the picker outside the scrolling rankings and frosted panels.
export function LeagueFilter({ league, setLeague }) {
  const [open, setOpen] = useState(false);
  const { present, ref, closing } = usePresence(open);
  return (
    <>
      <button
        className="league-filter"
        aria-label="Filter by league"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {competitionNames[league] || "All leagues"}
        <ChevronDown size={16} />
      </button>
      {present &&
        createPortal(
          <Sheet
            title="Filter by league"
            shade={ref}
            closing={closing}
            close={() => setOpen(false)}
          >
            {["all", 0, 1, 2, 3, 4].map((value) => (
              <PickerOption
                key={value}
                title={competitionNames[value] || "All leagues"}
                selected={league === value}
                click={() => {
                  setLeague(value);
                  setOpen(false);
                }}
              />
            ))}
          </Sheet>,
          document.body,
        )}
    </>
  );
}
