import { tr } from "../utils/i18n.js";
import { useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "./Dialog.jsx";
/**
 * Modal dialog wrapper with Tab focus trapping, arrow-key navigation over `.choice` items, and focus restoration.
 * Falls back to looking up `trigger.id` when the opener was unmounted (e.g., on first club follow).
 * @param props
 */
export function Sheet({ title, children, close }) {
  const [trigger] = useState(() => document.activeElement);
  const content = useRef(null);
  useLayoutEffect(() => {
    const dialog = content.current.closest("dialog");

    // Keep the first control's automatic tooltip off the score sheet.
    if (
      dialog.querySelector(
        ".game-details,.share-editor,.pick-sheet,.prediction-hub",
      )
    )
      content.current.focus({ preventScroll: true });
    function trap(event) {
      if (event.key !== "Tab" || event.defaultPrevented || !dialog.open) return;
      const items = [
        ...dialog.querySelectorAll(
          'button:enabled, input:enabled, textarea:enabled, select:enabled, summary, a[href], [tabindex="0"]',
        ),
      ].filter(
        (el) =>
          el.tabIndex >= 0 &&
          el.getClientRects().length &&
          !el.closest("[inert]"),
      );
      const first = items[0],
        last = items.at(-1);
      if (!first) return;
      if (
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    dialog.addEventListener("keydown", trap);
    return () => {
      dialog.removeEventListener("keydown", trap);
      queueMicrotask(() => {
        // On the first follow the picker is replaced by the saved clubs header.
        const target = trigger?.isConnected
          ? trigger
          : document.getElementById(trigger?.id);
        if (!document.querySelector("dialog[open]"))
          target?.focus({ preventScroll: true });
      });
    };
  }, [trigger]);
  const settings = title === "Settings";
  return (
    <Dialog
      title={tr(title)}
      close={close}
      variant={settings ? "preferences-dialog" : "club-dialog"}
    >
      <div
        ref={content}
        tabIndex={-1}
        className="outline-none"
        onKeyDown={(event) => {
          if (settings) return;
          const buttons = [...event.currentTarget.querySelectorAll(".choice")];
          if (!buttons.length) return;
          const index = buttons.indexOf(event.target);
          if (event.key === "Enter" && event.target.tagName === "INPUT")
            buttons[0]?.click();
          if (["ArrowUp", "ArrowDown"].includes(event.key)) {
            event.preventDefault();
            const next = index + (event.key === "ArrowDown" ? 1 : -1);
            (
              buttons[next] ||
              (next < 0 && event.currentTarget.querySelector("input"))
            )?.focus?.();
          }
        }}
      >
        {children}
      </div>
    </Dialog>
  );
}
