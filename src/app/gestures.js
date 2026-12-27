import "../styles/icon-motion.css";
import { reducedMotion } from "../utils/motion.js";
import "../styles/gestures.css";

// Only claim a single downward gesture. Upward scrolling, horizontal
// selectors, text entry and ordinary taps stay with the browser.
function startSheetDrag(event, sheet) {
  const touch = event.type === "touchstart";
  const start = touch ? event.touches[0] : event;
  if (touch && event.touches.length !== 1) return;
  const box = sheet.getBoundingClientRect();
  if (
    start.clientY < box.top ||
    start.clientY > box.bottom ||
    sheet.dataset.closing === "true"
  )
    return;
  const controller = new AbortController();
  const { signal } = controller;
  const options = { capture: true, passive: false, signal };
  let scrollers,
    lastY = start.clientY,
    offset = 0;
  function move(e) {
    if (touch && e.touches.length !== 1) return end(e);
    if (!touch && e.pointerId !== start.pointerId) return;
    const point = touch ? e.touches[0] : e;
    const dy = point.clientY - start.clientY,
      dx = point.clientX - start.clientX;
    if (!scrollers) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (dy <= Math.abs(dx) || !e.cancelable) return controller.abort();
      scrollers = scrollChain(event.target, sheet);
      for (const a of sheet.getAnimations()) {
        if (a.animationName === "forma-sheet" || a.id === "sheet-return")
          a.finish();
      }
      sheet.dataset.dragging = "true";
    }
    if (e.cancelable) e.preventDefault();
    let delta = point.clientY - lastY;
    lastY = point.clientY;
    // Unwind the sheet before scrolling back into the content on reversal.
    if (delta < 0) {
      const back = Math.min(offset, -delta);
      offset -= back;
      delta += back;
    }
    for (const node of scrollers) {
      const before = Math.max(0, node.scrollTop);
      const after = Math.min(
        node.scrollHeight - node.clientHeight,
        Math.max(0, before - delta),
      );
      node.scrollTop = after;
      delta -= before - after;
    }
    offset += Math.max(0, delta);
    sheet.style.translate = "0 " + offset + "px";
  }
  function end(e) {
    if (!touch && e.pointerId !== start.pointerId) return;
    controller.abort();
    if (!scrollers) return;
    if (e.cancelable) e.preventDefault();
    delete sheet.dataset.dragging;
    // A pointer release over the original control can otherwise activate it.
    function suppress(click) {
      if (click.detail) {
        click.preventDefault();
        click.stopPropagation();
      }
      clear();
    }
    function clear() {
      sheet.removeEventListener("click", suppress, true);
      document.removeEventListener("pointerdown", clear, true);
    }
    sheet.addEventListener("click", suppress, true);
    document.addEventListener("pointerdown", clear, true);
    setTimeout(clear, 400);
    const from = sheet.style.translate;
    sheet.style.removeProperty("translate");
    if (!offset) return;
    if (
      (e.type === "touchend" || e.type === "pointerup") &&
      offset > Math.min(100, sheet.offsetHeight * 0.28)
    ) {
      sheet.style.setProperty("--release", from);
      sheet.querySelector(".forma-dialog-title > button").click();
    } else if (!reducedMotion()) {
      sheet.animate([{ translate: from }, { translate: "0 0" }], {
        id: "sheet-return",
        duration: 240,
        easing: "cubic-bezier(.2,.85,.3,1)",
      });
    }
  }
  document.addEventListener(touch ? "touchmove" : "pointermove", move, options);
  for (const name of touch
    ? ["touchend", "touchcancel"]
    : ["pointerup", "pointercancel"])
    document.addEventListener(name, end, options);
  sheet.addEventListener("close", () => controller.abort(), { signal });
}

function scrollChain(target, sheet) {
  const list = [];
  const scrollable = (node) =>
    node.scrollHeight > node.clientHeight &&
    /auto|scroll/.test(getComputedStyle(node).overflowY);
  for (let node = target; node && node !== sheet; node = node.parentElement) {
    if (scrollable(node)) list.push(node);
  }
  // The title, padding and search bar sit outside the main scrolling area.
  if (!list.length) {
    const body = [
      ...sheet.querySelectorAll(
        ".settings-body,.club-results,[role=listbox],.outline-none",
      ),
    ].find(scrollable);
    if (body) list.push(body);
  }
  if (scrollable(sheet)) list.push(sheet);
  return list;
}
function mobileSheet(event) {
  return (
    matchMedia("(width < 800px)").matches &&
    event.target.closest("dialog.forma-dialog[open]")
  );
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
    if (button.closest("[data-dragging]")) return;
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
    if (e.type !== "pointerup" || button.closest("[data-dragging]")) return;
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
    const sheet = mobileSheet(event);
    if (sheet) startSheetDrag(event, sheet);
    if (event.target.closest(".forma-nav")) event.stopPropagation();
  },
  { capture: true, passive: true },
);
document.addEventListener(
  "pointerdown",
  (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const sheet = mobileSheet(event);
    if (sheet) {
      // Do not let Forma's handle apply a second translation.
      if (
        event.target.closest(".forma-dialog-title") &&
        !event.target.closest("button")
      )
        event.stopPropagation();
      if (event.pointerType !== "touch") startSheetDrag(event, sheet);
    }
    const button = event.target.closest(
      ":is(.forma-nav,.segments).forma-track > button",
    );
    if (button && !button.disabled) glide(event, button);
  },
  true,
);
