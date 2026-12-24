import { Action as FormaAction } from "@anish-thapa4/forma";
import { Check } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

/**
 * Selectable option row used in search and club-tracking sheets with optional crest and checkmark state.
 * @param props
 */
export function PickerOption({ title, sub, selected, click, team, tracking }) {
  return (
    <FormaAction
      tooltip={title}
      aria-pressed={tracking ? selected : undefined}
      className={"choice " + (selected ? "chosen" : "")}
      onClick={click}
    >
      {team && <ClubCrest team={team} />}
      <div>
        {title}
        {sub && <small>{sub}</small>}
      </div>
      {selected && (
        <span className="circle on">
          <Check size={15} />
        </span>
      )}
    </FormaAction>
  );
}
