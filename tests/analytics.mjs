import assert from "node:assert/strict";
import test from "node:test";
import {
  analyticsAllowed,
  planFirstStar,
  planVisit,
  setTransportForTests,
  trackEvent,
} from "../src/utils/analytics.mjs";

const DAY = 86400000;

test("first visit fires once and stamps the state", () => {
  const first = planVisit(undefined, 1000);
  assert.deepEqual(first.events, ["first_visit"]);
  assert.deepEqual(planVisit(first.state, 1000 + DAY).events, []);
});

test("return_7d fires once, only in the 2-7 day window", () => {
  const state = { firstVisit: 0 };
  assert.deepEqual(planVisit(state, DAY).events, []);
  const back = planVisit(state, 3 * DAY);
  assert.deepEqual(back.events, ["return_7d"]);
  assert.deepEqual(planVisit(back.state, 4 * DAY).events, []);
  assert.deepEqual(planVisit(state, 30 * DAY).events, []);
});

test("first star fires once", () => {
  const star = planFirstStar(undefined);
  assert.deepEqual(star.events, ["club_starred_first"]);
  assert.deepEqual(planFirstStar(star.state).events, []);
});

test("do not track and global privacy control opt out", () => {
  assert.equal(analyticsAllowed({}), true);
  assert.equal(analyticsAllowed({ doNotTrack: "1" }), false);
  assert.equal(analyticsAllowed({ globalPrivacyControl: true }), false);
});

test("only fixed-vocabulary events with no properties are sent", () => {
  const sent = [];
  setTransportForTests((payload) => sent.push(payload));
  assert.equal(trackEvent("first_visit"), true);
  assert.equal(trackEvent("learn_completed"), true);
  assert.equal(trackEvent("share_tap", "league"), true);
  assert.equal(trackEvent("share_tap", "bayern-munich"), false);
  assert.equal(trackEvent("club_viewed"), false);
  assert.deepEqual(
    sent.map((p) => p.path),
    ["first_visit", "learn_completed", "share_tap-league"],
  );
  for (const payload of sent) {
    assert.equal(payload.event, true);
    assert.equal(payload.referrer, "");
    assert.equal(payload.title, "");
  }
});
