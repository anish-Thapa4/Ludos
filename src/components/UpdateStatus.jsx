import { Clock3, RefreshCw } from "lucide-react";
// Shows the local timestamp of the current snapshot and transient refresh feedback.
export function UpdateStatus({ updated, refreshing, notice }) {
  const stamp = new Date(updated);
  return (
    <div className="sync-line" role="status">
      <span key={refreshing ? "refresh" : notice || updated}>
        {refreshing ? (
          <RefreshCw size={13} className="animate-spin" />
        ) : (
          <Clock3 size={13} />
        )}
        {refreshing
          ? "Refreshing…"
          : notice || (
              <time dateTime={stamp.toISOString()}>
                Updated{" "}
                {stamp.toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                ·{" "}
                {stamp.toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            )}
      </span>
    </div>
  );
}
