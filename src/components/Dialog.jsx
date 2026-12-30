import { Dialog as FormaDialog } from "@anish-thapa4/forma";
import { useLayoutEffect, useRef } from "react";

// Dialog transitions (search → match) reuse the same history slot. A
// navigation out of a dialog replaces that slot in useRouter instead.
let active,
  sequence = 0;
export function Dialog({ close, ...props }) {
  const latest = useRef(close);
  useLayoutEffect(() => {
    latest.current = close;
  });
  useLayoutEffect(() => {
    const id = ++sequence;
    const base = new URL(location.href);
    for (const key of ["match", "player", "track"])
      base.searchParams.delete(key);
    const state = { view: history.state?.view };
    if (!history.state?.popup) {
      history.replaceState(state, "", base);
      history.pushState({ ...state, popup: id }, "", location.href);
    } else history.replaceState({ ...state, popup: id }, "", base);
    active = id;
    function back(event) {
      if (active !== id) return;
      event.stopImmediatePropagation();
      active = null;
      latest.current();
    }
    window.addEventListener("popstate", back, true);
    return () => {
      window.removeEventListener("popstate", back, true);
      queueMicrotask(() => {
        if (active !== id) return;
        active = null;
        if (history.state?.popup === id) history.back();
      });
    };
  }, []);
  return <FormaDialog {...props} close={close} />;
}
