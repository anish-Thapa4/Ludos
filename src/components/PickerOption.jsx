import { Action as FormaAction } from "@anish-thapa4/forma";
import { Check } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

// Renders a selectable sheet row with an optional crest and selection mark.
export function PickerOption({ title, sub, selected, click, team, tracking }) {
  return (
    <FormaAction
      tooltip={title}
      aria-label={title}
      aria-description={sub}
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
