import { useEffect, useState } from "react";
import { Action } from "@anish-thapa4/forma";
import { X } from "lucide-react";

// Render inside an open dialog so announcements and actions remain accessible.
export function Toast({ notice, dismiss }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!notice || paused) return;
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
      <span role="status" aria-atomic="true">
        {notice.message}
      </span>
      {notice.action && (
        <Action
          onClick={() => {
            dismiss();
            notice.action();
          }}
        >
          {notice.label}
        </Action>
      )}
      <Action aria-label="Dismiss confirmation" onClick={dismiss}>
        <X size={16} />
      </Action>
    </div>
  );
}
