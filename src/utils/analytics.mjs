// Aggregate counts only. No pageviews: Ludos paths contain club names,
// so the only payload ever sent is a fixed-vocabulary event name.
export const ANALYTICS_EVENTS = Object.freeze([
  "first_visit",
  "club_starred_first",
  "return_7d",
  "calendar_export",
  "tracking_link_import",
  "pwa_install",
  "share_tap",
  "simulator_use",
  "fixture_starred",
  "player_starred",
  "prediction_made",
  "compare_view",
  "learn_completed",
]);
const SHARE_PAGE_TYPES = Object.freeze([
  "home",
  "league",
  "cup",
  "club",
  "stats",
]);
const DAY = 86400000;
const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function analyticsAllowed(nav = globalThis.navigator) {
  return !(nav?.doNotTrack === "1" || nav?.globalPrivacyControl === true);
}

// Pure: given the saved analytics state, which visit events fire now?
export function planVisit(state, now = Date.now()) {
  const saved = record(state) ? state : {};
  if (!Number.isFinite(saved.firstVisit))
    return {
      events: ["first_visit"],
      state: { ...saved, firstVisit: now },
    };
  const age = now - saved.firstVisit;
  if (!saved.returnCounted && age >= 2 * DAY && age <= 7 * DAY)
    return {
      events: ["return_7d"],
      state: { ...saved, returnCounted: true },
    };
  if (!saved.returnCounted && age > 7 * DAY)
    return { events: [], state: { ...saved, returnCounted: true } };
  return { events: [], state: saved };
}

export function planFirstStar(state) {
  const saved = record(state) ? state : {};
  if (saved.starCounted) return { events: [], state: saved };
  return {
    events: ["club_starred_first"],
    state: { ...saved, starCounted: true },
  };
}

let enabled = false;
let queue = [];
let transport = (payload) => queue.push(payload);

export function trackEvent(event, pageType) {
  if (!enabled || !ANALYTICS_EVENTS.includes(event)) return false;
  if (event === "share_tap" && !SHARE_PAGE_TYPES.includes(pageType))
    return false;
  transport({
    path: event === "share_tap" ? `share_tap-${pageType}` : event,
    event: true,
    no_session: true,
    referrer: "",
    title: "",
  });
  return true;
}

// Returns false (and sends nothing, sets no flags) when there is no site
// code yet or the visitor opted out via Do Not Track / Global Privacy
// Control.
export function initAnalytics(code) {
  if (!code || !analyticsAllowed() || typeof document === "undefined")
    return false;
  enabled = true;
  window.goatcounter = {
    no_onload: true,
    no_events: true,
    allow_local: import.meta.env?.DEV === true,
  };
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  script.onload = () => {
    transport = (payload) => window.goatcounter.count(payload);
    queue.splice(0).forEach(transport);
  };
  script.onerror = () => {
    queue = [];
    transport = () => {};
  };
  document.head.append(script);
  return true;
}

// Test seam: capture payloads instead of sending them.
export function setTransportForTests(fn) {
  enabled = true;
  transport = fn;
}
