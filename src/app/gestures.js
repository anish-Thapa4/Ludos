import "../styles/icon-motion.css";
import { reducedMotion } from "../utils/motion.js";
import "../styles/gestures.css";

// Forma clears inline translate on release. Preserve that position for both
// the dismissal animation and the short return when the sheet stays open.
function grabSheet(event, title) {
  const sheet = title.closest("dialog");
  if (
    !sheet ||
    event.target.closest("button") ||
    !matchMedia("(width < 800px)").matches ||
    reducedMotion()
  )
    return;
  for (const animation of sheet.getAnimations()) {
    if (
      animation.animationName === "forma-sheet" ||
      animation.id === "sheet-return"
    )
      animation.finish();
  }
  sheet.style.willChange = "translate";
  function release(e) {
    if (e.pointerId !== event.pointerId) return;
    for (const type of ends) title.removeEventListener(type, release, true);
    const offset = sheet.style.translate;
    sheet.style.removeProperty("will-change");
    if (!offset) return;
    sheet.style.setProperty("--release", offset);
    requestAnimationFrame(() => {
      if (sheet.dataset.closing === "true") return;
      sheet.style.removeProperty("--release");
      sheet.animate([{ translate: offset }, { translate: "0 0" }], {
        id: "sheet-return",
        duration: 240,
        easing: "cubic-bezier(.2,.85,.3,1)",
      });
    });
  }
  for (const type of ends) title.addEventListener(type, release, true);
}

const ends = ["pointerup", "pointercancel", "lostpointercapture"];
function glide(event, button) {
  const track = button.closest(".forma-track");
  const bounds = track.getBoundingClientRect();
  const items = Array.from(
    track.querySelectorAll(":scope > button"),
    (node) => ({
      node,
      rect: node.getBoundingClientRect(),
    }),
  );
  const origin = bounds.left + track.clientLeft - track.scrollLeft;
  const top = bounds.top + track.clientTop - track.scrollTop;
  const wrapped = items[0].rect.bottom <= items.at(-1).rect.top;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  let preview, displacement;
  button.setPointerCapture(event.pointerId);
  function move(e) {
    if (
      e.pointerId !== event.pointerId ||
      (!preview &&
        Math.abs(e.clientX - event.clientX) < 5 &&
        (!wrapped || Math.abs(e.clientY - event.clientY) < 5))
    )
      return;
    // Select the nearest rectangle, including wrapped rounds and uneven buttons.
    function distance({ rect }) {
      return Math.hypot(
        e.clientX - clamp(e.clientX, rect.left, rect.right),
        e.clientY - clamp(e.clientY, rect.top, rect.bottom),
      );
    }
    const item = items.reduce((best, next) =>
      distance(next) < distance(best) ? next : best,
    );
    const row = wrapped
      ? items.filter(({ rect }) => rect.top === item.rect.top)
      : items;
    if (preview !== item.node) {
      preview?.removeAttribute("data-preview");
      preview = item.node;
      preview.dataset.preview = "";
      track.style.setProperty("--pill-y", item.rect.top - top + "px");
      track.style.setProperty("--pill-height", item.rect.height + "px");
      track.style.setProperty("--pill-width", item.rect.width + "px");
    }
    const left = Math.max(
      row[0].rect.left,
      Math.min(
        e.clientX - item.rect.width / 2,
        row.at(-1).rect.right - item.rect.width,
      ),
    );
    displacement = left - item.rect.left;
    track.style.setProperty("--pill-x", left - origin + "px");
  }
  function finish(e) {
    if (e.pointerId !== event.pointerId) return;
    button.removeEventListener("pointermove", move);
    for (const type of ends) button.removeEventListener(type, finish);
    if (e.type === "pointerup" && preview) move(e);
    if (!preview) return;
    preview.removeAttribute("data-preview");
    track.style.removeProperty("--pill-height");
    track.style.removeProperty("--pill-y");
    track.style.removeProperty("--pill-width");
    track.style.removeProperty("--pill-x");
    if (e.type !== "pointerup") return;
    // Ignore the compatibility click on the captured button after release.
    function suppress(click) {
      if (click.detail) click.stopPropagation();
    }
    const clear = () => track.removeEventListener("click", suppress, true);
    track.addEventListener("click", suppress, true);
    track.addEventListener("pointerdown", clear, { once: true, capture: true });
    setTimeout(clear, 350);
    if (e.clientY < bounds.top - 36 || e.clientY > bounds.bottom + 36) return;
    if (preview.disabled) return;
    preview.click();
    requestAnimationFrame(() => {
      const indicator = track.querySelector(".forma-indicator");
      if (!indicator || reducedMotion()) return;
      for (const animation of indicator.getAnimations())
        if (animation.animationName === "forma-slide") animation.cancel();
      indicator.animate(
        [
          { translate: displacement + "px 0", scale: "1.08 .94" },
          {
            translate: -displacement * 0.07 + "px 0",
            scale: ".97 1.04",
            offset: 0.6,
          },
          { translate: "0 0", scale: "1" },
        ],
        { duration: 300 },
      );
    });
  }
  button.addEventListener("pointermove", move);
  for (const type of ends) button.addEventListener(type, finish);
}

// Replace Forma's one-page swipe only on the primary navigation.
document.addEventListener(
  "touchstart",
  (event) => {
    if (event.target.closest(".forma-nav")) event.stopPropagation();
  },
  { capture: true, passive: true },
);
document.addEventListener(
  "pointerdown",
  (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const title = event.target.closest(".forma-dialog-title");
    if (title) grabSheet(event, title);
    const button = event.target.closest(
      ":is(.forma-nav,.segments).forma-track > button",
    );
    if (button && !button.disabled) glide(event, button);
  },
  true,
);
