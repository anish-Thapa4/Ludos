import "../styles/icon-motion.css";
import { reducedMotion } from "../utils/motion.js";
import "../styles/gestures.css";

// Decide ownership once, before native scrolling starts. A swipe that
// reaches the top partway through stays native through deceleration.
function startSheetDrag(event, sheet) {
  const touch = event.type === "touchstart";
  const start = touch ? event.touches[0] : event;
  if (touch && event.touches.length !== 1) return;
  const box = sheet.getBoundingClientRect();
  if (
    start.clientY < box.top ||
    start.clientY > box.bottom ||
    sheet.dataset.closing === "true" ||
    event.target.closest("input,textarea,select") ||
    scrollChain(event.target, sheet).some((node) => node.scrollTop > 0)
  )
    return;

  const partial = sheet.matches(":has(.game-details):not([data-full])");
  const handle = event.target.closest(".forma-dialog-title");
  const controller = new AbortController();
  const { signal } = controller;
  const options = { capture: true, passive: false, signal };
  let claimed = false,
    offset = 0,
    sample = 0,
    time = event.timeStamp,
    velocity = 0;
  function move(e) {
    if (touch && e.touches.length !== 1) return end(e);
    if (!touch && e.pointerId !== start.pointerId) return;
    const point = touch ? e.touches[0] : e;
    const dy = point.clientY - start.clientY,
      dx = point.clientX - start.clientX;
    if (!claimed) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (
        Math.abs(dy) <= Math.abs(dx) ||
        !e.cancelable ||
        (dy < 0 && !partial && !handle)
      )
        return controller.abort();
      for (const a of sheet.getAnimations()) {
        if (a.animationName === "forma-sheet" || a.id === "sheet-return")
          a.finish();
      }
      claimed = true;
      sheet.dataset.dragging = "true";
    }
    if (e.cancelable) e.preventDefault();
    const elapsed = e.timeStamp - time;
    if (elapsed >= 12) {
      velocity = (dy - sample) / elapsed;
      sample = dy;
      time = e.timeStamp;
    }
    offset = dy;
    if (partial) sheet.style.height = box.height + Math.max(0, -dy) + "px";
    const translation = dy < 0 ? (partial ? 0 : Math.max(-16, dy * 0.12)) : dy;
    sheet.style.translate = "0 " + translation + "px";
    sheet.style.setProperty(
      "--shade",
      Math.max(0, 1 - Math.max(0, dy) / (box.height * 0.65)),
    );
  }
  function end(e) {
    if (!touch && e.pointerId !== start.pointerId) return;
    controller.abort();
    if (!claimed) return;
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
    const released = e.type === "touchend" || e.type === "pointerup";
    const from = sheet.style.translate;
    const height = sheet.offsetHeight;
    sheet.style.removeProperty("height");
    sheet.style.removeProperty("translate");
    if (e.timeStamp - time > 90) velocity = 0;
    if (
      released &&
      (offset > Math.min(100, box.height * 0.28) ||
        (offset > 32 && velocity > 0.55))
    ) {
      sheet.style.setProperty("--release", from);
      sheet.querySelector(".forma-dialog-title > button").click();
      return;
    }
    sheet.style.removeProperty("--shade");
    if (partial && released && offset < -36) sheet.dataset.full = "true";
    if (!reducedMotion()) {
      sheet.animate(
        [
          { translate: from, height: height + "px" },
          { translate: "0 0", height: sheet.offsetHeight + "px" },
        ],
        {
          id: "sheet-return",
          duration: 340,
          easing: "cubic-bezier(.2,.95,.35,1.14)",
        },
      );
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

function changeDay(panel, step) {
  const arrows = panel.querySelectorAll(".match-days > .circle");
  const arrow = arrows[step === 1 ? 1 : 0];
  if (!arrow || arrow.disabled) return false;
  arrow.click();
  panel.querySelector(".day-games")?.scrollTo(0, 0);
  return true;
}
document.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    !["ArrowLeft", "ArrowRight"].includes(e.key) ||
    e.target.closest(
      "input,textarea,select,[contenteditable],.ludos-picker,.forma-track,dialog",
    ) ||
    document.querySelector("dialog[open]")
  )
    return;
  const panel =
    e.target.closest(".card:has(.match-days)") ??
    document.querySelector(".card:has(.match-days):hover") ??
    (e.target === document.body &&
      document.querySelector(".card:has(.match-days)"));
  if (panel && changeDay(panel, e.key === "ArrowRight" ? 1 : -1))
    e.preventDefault();
});

document.addEventListener(
  "touchstart",
  (event) => {
    const target = event.target;
    if (
      event.touches.length !== 1 ||
      target.closest(
        "dialog,input,select,textarea,.forma-track,.day-strip,.forma-menu",
      ) ||
      document.querySelector("dialog[open]")
    )
      return;
    const start = event.touches[0];
    if (start.clientX < 22 || start.clientX > innerWidth - 22) return;
    const panel = target.closest(".day-games")?.closest(".card");
    const tabs =
      target.closest(".league-layout") &&
      document.querySelector(".league-switch");
    let pull =
      scrollY <= 0 &&
      (navigator.standalone ||
        matchMedia("(display-mode: standalone)").matches);
    if (!panel && !tabs && !pull) return;
    for (
      let node = target;
      node && node !== document.body;
      node = node.parentElement
    ) {
      if (
        node.scrollWidth > node.clientWidth + 1 &&
        /auto|scroll/.test(getComputedStyle(node).overflowX)
      )
        return;
      if (node.scrollTop > 0) pull = false;
    }
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: false };
    const refresh = document.querySelector("[data-refresh]");
    let pulling = false;
    function finish(e) {
      controller.abort();
      refresh?.style.removeProperty("--pull");
      if (e.type !== "touchend") return;
      const end = e.changedTouches[0],
        dx = end.clientX - start.clientX,
        dy = end.clientY - start.clientY;
      if (pulling) {
        if (dy > 85) refresh?.click();
        return;
      }
      if (Math.abs(dx) < 52 || Math.abs(dx) < 1.6 * Math.abs(dy)) return;
      const step = dx < 0 ? 1 : -1;
      if (panel && changeDay(panel, step)) return;
      const selected = tabs?.querySelector(
        ".on,[aria-pressed=true],[aria-selected=true],[aria-current]",
      );
      const next =
        step === 1
          ? selected?.nextElementSibling
          : selected?.previousElementSibling;
      if (next?.matches("button")) next.click();
    }
    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length !== 1) return finish(e);
        const point = e.touches[0],
          dy = point.clientY - start.clientY;
        if (!pull || !refresh) return;
        if (!pulling && Math.abs(dy) < 6) return;
        if (
          !pulling &&
          (dy < Math.abs(point.clientX - start.clientX) || !e.cancelable)
        ) {
          pull = false;
          return;
        }
        pulling = true;
        if (e.cancelable) e.preventDefault();
        refresh.style.setProperty("--pull", Math.min(1, Math.max(0, dy / 85)));
      },
      options,
    );
    for (const type of ["touchend", "touchcancel"])
      document.addEventListener(type, finish, options);
  },
  { passive: true },
);
