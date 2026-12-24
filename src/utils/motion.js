import { useLayoutEffect, useRef, useState } from "react";

/**
 * Checks whether animations should be suppressed via the app's still toggle or OS reduced-motion preference.
 * @returns {boolean}
 */
export function reducedMotion() {
  return (
    document.documentElement.dataset.still === "true" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function scrollBehavior() {
  return reducedMotion() ? "instant" : "smooth";
}

/**
 * Keeps a closing panel mounted until its CSS animations settle, cancelling teardown if reopened.
 * @param {boolean} value
 * @returns {{ present: boolean, ref: object, closing: boolean }}
 */
export function usePresence(value) {
  const [last, setLast] = useState(value);
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (value || !ref.current) return setLast(value);
    const animations = ref.current.getAnimations();
    if (!animations.length) return setLast(value);
    let cancelled = false;
    Promise.allSettled(animations.map((animation) => animation.finished)).then(
      () => {
        if (!cancelled) setLast(value);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [value]);
  return { present: value || last, ref, closing: !value };
}

/**
 * Animates the active button's `.indicator` element between siblings using FLIP measurements.
 * Handles variable-width labels by scaling and translating from the previously selected button.
 * @param {unknown} selection Dependency triggering measurement when the active tab changes.
 * @returns {object} Ref to attach to the button container.
 */
export function useIndicator(selection) {
  const group = useRef(null);
  const previous = useRef(null);
  useLayoutEffect(() => {
    const active = group.current.querySelector(":scope > button.on");
    const from = previous.current;
    previous.current = active;
    if (
      group.current.matches(".chips") ||
      !active ||
      !from?.isConnected ||
      from === active ||
      reducedMotion()
    )
      return;
    if (!active.offsetWidth || from.offsetTop !== active.offsetTop) return;
    const indicator = active.querySelector(".indicator");
    indicator.animate(
      [
        {
          transform: `translateX(${from.offsetLeft - active.offsetLeft}px) scaleX(${from.offsetWidth / active.offsetWidth})`,
        },
        { transform: "none" },
      ],
      { duration: 280, easing: "cubic-bezier(.19,.92,.24,1.04)" },
    );
  }, [selection]);
  return group;
}

// Reveal only newly visible items. Fast scrolling never queues an entire league.
const entries = new IntersectionObserver((changes) => {
  let index = 0;
  for (const { target, isIntersecting } of changes) {
    if (!isIntersecting) continue;
    entries.unobserve(target);
    target.style.setProperty("--delay", Math.min(index++, 8) * 24 + "ms");
    target.dataset.entry = "visible";
  }
});

/**
 * Ref callback that staggers reveal animations as items enter the viewport via a shared IntersectionObserver.
 * @param {Element | null} node
 * @returns {(() => void) | undefined}
 */
export function revealOnEntry(node) {
  if (!node || reducedMotion()) return;
  node.dataset.entry = "pending";
  entries.observe(node);
  return () => entries.unobserve(node);
}
