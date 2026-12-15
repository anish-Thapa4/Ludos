import { color } from "../utils/football.js";
import { Star } from "lucide-react";

// Lists the qualification zones found in the current table.
export function QualificationLegend({ table, places }) {
  return (
    <div className="legend">
      {[...new Set(table.map((team) => team.zone).filter(Boolean))].map((z) => (
        <span key={z}>
          <em style={{ background: color(z) }} />
          {z}
          {places &&
            " · " +
              table
                .filter((team) => team.zone === z)
                .map((team) => team.stats[0])
                .join(", ")}
        </span>
      ))}
      {!places && (
        <>
          <span>
            <i />
            Bayern
          </span>
          <span>
            <Star size={13} fill="currentColor" />
            Tracked
          </span>
        </>
      )}
    </div>
  );
}
