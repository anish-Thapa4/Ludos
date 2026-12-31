// Aggregate counts only. No pageviews: Ludos paths contain club names,
// so the only payload ever sent is a fixed-vocabulary event name.
export const ANALYTICS_EVENTS = Object.freeze([
  "first_visit",
  "visit",
  "view_home",
  "view_leagues",
  "view_cups",
  "view_my_clubs",
  "view_stats",
  "view_learn",
  "view_about",
  "club_added",
  "club_removed",
  "primary_changed",
  "club_details",
  "schedule_filtered",
  "past_games",
  "match_open",
  "lineups_open",
  "timeline_open",
  "reminder_set",
  "reminder_removed",
  "prediction_started",
  "archive_selected",
  "player_board",
  "calendar_open",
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
  "clubs",
  "compare",
  "player",
  "match",
]);
const DAY = 86400000;
const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Reports whether browser privacy flags permit sending aggregate analytics events.
 * @param {Navigator} [nav]
 * @returns {boolean}
 */
export function analyticsAllowed(nav = globalThis.navigator) {
  return !(nav?.doNotTrack === "1" || nav?.globalPrivacyControl === true);
}

/**
 * Determines which visit milestone event should fire from persisted analytics state without mutating it.
 * @param {object} state
 * @param {number} [now]
 * @returns {{ events: string[], state: object }}
 */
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

/**
 * Fires the first-club-starred milestone at most once per stored analytics state.
 * @param {object} state
 * @returns {{ events: string[], state: object }}
 */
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

/**
 * Queues or sends a fixed-vocabulary analytics event without attaching page URLs or club names.
 * @param {string} event
 * @param {string} [pageType] Required when event is `share_tap`.
 * @returns {boolean}
 */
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

/**
 * Loads the GoatCounter script when a site code is configured and privacy signals allow tracking.
 * @param {string} code
 * @returns {boolean} False when disabled, unconfigured, or running outside a browser document.
 */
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
  script.referrerPolicy = "no-referrer";
  script.src = "https://gc.zgo.at/count.js";
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  function disableTransport() {
    queue = [];
    transport = () => {};
  }
  script.onload = () => {
    // Content blockers may return an empty script with a successful status.
    if (typeof window.goatcounter?.count !== "function") {
      disableTransport();
      return;
    }
    transport = (payload) => window.goatcounter.count(payload);
    queue.splice(0).forEach(transport);
  };
  script.onerror = disableTransport;
  document.head.append(script);
  return true;
}

/**
 * Replaces the analytics transport in tests to capture event payloads without network requests.
 * @param {(payload: object) => void} fn
 */
export function setTransportForTests(fn) {
  enabled = true;
  transport = fn;
}
