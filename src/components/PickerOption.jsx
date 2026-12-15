import { Check } from "lucide-react";
import { ClubCrest } from "./ClubCrest.jsx";

export function PickerOption({ title, sub, selected, click, team }) {
  return (
    <button className={"choice " + (selected ? "chosen" : "")} onClick={click}>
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
    </button>
  );
}
