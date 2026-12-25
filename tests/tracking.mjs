import test from "node:test";
import assert from "node:assert/strict";
import {
  trackingPath,
  proposal,
  importClubs,
} from "../src/utils/clubLinks.mjs";
const root = new URL("https://example.org/Ludos/");
const read = (path) =>
  proposal(new URL(path, root), root, { 359: true, 132: true });
test("tracking links round-trip, merge by default and replace explicitly", () => {
  const shared = read(trackingPath(["359", "132"], "132"));
  assert.deepEqual(shared, { ids: ["359", "132"], primary: "132", skipped: 0 });
  assert.deepEqual(importClubs(shared, ["86", "359"], "86"), {
    ids: ["86", "359", "132"],
    primary: "86",
  });
  for (const result of [
    importClubs(shared, ["86"], "86", true),
    importClubs(shared, [], null),
  ])
    assert.deepEqual(result, { ids: shared.ids, primary: "132" });
});
test("skip unknown clubs, remove duplicates, ignore unrelated primary", () => {
  assert.deepEqual(read("?track=v1.359.359.7.8.8&primary=132"), {
    ids: ["359"],
    primary: null,
    skipped: 2,
  });
});
test("reject malformed, empty, unknown and non-home proposals", () => {
  for (const path of [
    "",
    "?track=v2.359",
    "?track=v1.359.x",
    "?track=v1.7",
    "?track=v1.",
    "?track=v1.359&track=v1.132",
    "leagues/?track=v1.359",
    "stats/arsenal-359/?track=v1.359",
    "https://other.example/Ludos/?track=v1.359",
  ])
    assert.equal(read(path), null);
});
