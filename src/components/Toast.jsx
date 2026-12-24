import { useEffect, useState } from "react";
import { Action, Notice } from "@anish-thapa4/forma";
import { ArrowRight, Undo2 } from "lucide-react";

/**
 * Accessible auto-dismissing toast banner that pauses its timer while hovered or focused.
 * Rendered inside open dialogs so announcements and undo actions remain reachable.
 * @param props
 */
export function Toast({ notice, dismiss }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!notice || notice.persistent || paused) return;
    const timeout = setTimeout(dismiss, 6000);
    return () => clearTimeout(timeout);
  }, [notice, paused, dismiss]);
  if (!notice) return null;
  return (
    <div
      className="club-toast"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={(e) =>
        setPaused(e.currentTarget.contains(document.activeElement))
      }
      onFocus={() => setPaused(true)}
      onBlur={(e) => setPaused(e.currentTarget.matches(":hover"))}
    >
      <Notice
        title={
          <span role="status" aria-live="polite" aria-atomic="true">
            {notice.message}
          </span>
        }
        onDismiss={dismiss}
      >
        {notice.action && (
          <Action
            className="notice-action"
            onClick={() => {
              (notice.dismissAction ?? dismiss)();
              notice.action();
            }}
          >
            {notice.label === "Undo" && <Undo2 size={15} />}
            {notice.label}
            {notice.label === "View" && <ArrowRight size={15} />}
          </Action>
        )}
      </Notice>
    </div>
  );
}
