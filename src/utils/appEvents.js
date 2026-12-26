import { read, save } from "./storage.js";

let events;
// The initial route may render before the optional module finishes loading.
let initialPage;

// A privacy extension can block the entire analytics module.
export async function startEvents() {
  try {
    const api = await import("./analytics.mjs");
    if (!api.initAnalytics("ludos")) return;
    const visit = api.planVisit(read("analytics"));
    save("analytics", visit.state);
    visit.events.forEach((event) => api.trackEvent(event));
    events = api;
    trackEvent("visit");
    if (initialPage) trackEvent(initialPage);
  } catch (error) {
    if (import.meta.env.DEV) console.warn("Analytics unavailable", error);
  }
}

export function recordPage(event) {
  if (!events) initialPage = event;
  else trackEvent(event);
}

export function trackEvent(event, pageType) {
  return events?.trackEvent(event, pageType) ?? false;
}

export function recordFirstStar() {
  if (!events) return;
  const star = events.planFirstStar(read("analytics"));
  if (star.events.length) {
    save("analytics", star.state);
    trackEvent("club_starred_first");
  }
}
