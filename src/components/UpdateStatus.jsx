import { seasonLabel } from "../data/competitions.mjs";
import { time } from "../utils/football.js";
import { Clock3, RefreshCw } from "lucide-react";
// Shows the local timestamp of the current snapshot and transient refresh feedback.
export function UpdateStatus({ hour12, updated, refreshing, notice, archive }) {
  const stamp = new Date(updated);
  return (
    <div className="sync-line" data-refreshing={refreshing} role="status">
      <span key={refreshing ? "refresh" : notice || updated}>
        {refreshing ? (
          <RefreshCw size={13} className="animate-spin" />
        ) : (
          <Clock3 size={13} />
        )}
        {refreshing
          ? "Refreshing…"
          : notice ||
            (archive ? (
              seasonLabel(archive) + " · Season archive"
            ) : (
              <time dateTime={stamp.toISOString()}>
                Updated{" "}
                {stamp.toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                · {time(stamp, hour12)}
              </time>
            ))}
      </span>
    </div>
  );
}
