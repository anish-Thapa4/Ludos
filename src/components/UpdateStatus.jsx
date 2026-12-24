import { tr } from "../utils/i18n.js";
import { seasonLabel } from "../data/competitions.mjs";
import { time } from "../utils/football.js";
import { Clock3, RefreshCw } from "lucide-react";
/**
 * Status line showing snapshot freshness, archive label, live refresh spinner, or transient update notice.
 * @param props
 */
export function UpdateStatus({
  hour12,
  updated,
  refreshing,
  notice,
  stale,
  archive,
}) {
  const stamp = new Date(updated);
  const minutes = Math.max(0, Math.floor((Date.now() - updated) / 60000));
  return (
    <div
      className="sync-line"
      data-stale={stale}
      data-refreshing={refreshing}
      role="status"
    >
      <span key={refreshing ? "refresh" : notice || updated}>
        {refreshing ? (
          <RefreshCw size={13} className="animate-spin" />
        ) : (
          <Clock3 size={13} />
        )}
        {refreshing
          ? tr("Refreshing…")
          : notice ||
            (archive ? (
              seasonLabel(archive) + " · " + tr("Season archive")
            ) : (
              <time dateTime={stamp.toISOString()}>
                {stale && "Delayed · "}
                {tr("Updated")}{" "}
                {minutes < 1
                  ? tr("just now")
                  : minutes < 60
                    ? new Intl.RelativeTimeFormat(
                        document.documentElement.lang,
                        { style: "short" },
                      ).format(-minutes, "minute")
                    : (stamp.toDateString() === new Date().toDateString()
                        ? ""
                        : stamp.toLocaleDateString(
                            document.documentElement.lang === "en"
                              ? "en-GB"
                              : document.documentElement.lang,
                            {
                              day: "numeric",
                              month: "short",
                            },
                          ) + " · ") + time(stamp, hour12)}
              </time>
            ))}
      </span>
    </div>
  );
}
