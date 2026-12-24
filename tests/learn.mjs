import assert from "node:assert";
import {
  LESSONS,
  nextLesson,
  validLearn,
  offsideVerdict,
  searchLearn,
} from "../src/data/learn.mjs";
import { lessonIds } from "../src/data/learnProgress.mjs";
assert.deepEqual(
  LESSONS.map(({ id }) => id),
  lessonIds,
);
assert.equal(nextLesson([]).id, "match");
assert.equal(nextLesson(LESSONS.map((l) => l.id)), null);
assert.deepEqual(validLearn({ done: ["table", "table", "nope"], size: 99 }), {
  done: ["table"],
  size: 16,
});
assert.deepEqual(validLearn(null), { done: [], size: 16 });
assert.equal(offsideVerdict(10, 10, 20).offside, false);
assert.equal(offsideVerdict(9, 10, 20).offside, true);
assert.equal(offsideVerdict(5, 10, 4).offside, false);
assert.equal(offsideVerdict(11, 10, 20).offside, false);
const entries = [
  { kind: "word", id: "gd", title: "GD", text: "goal difference" },
  {
    kind: "lesson",
    id: "restarts",
    title: "Restarts, fouls & offside",
    text: "offside corner",
  },
];
assert.equal(searchLearn("offside", entries)[0].id, "restarts");
assert.equal(searchLearn("goal", entries)[0].id, "gd");
assert.deepEqual(searchLearn("x", entries), []);
console.log("learn ok");
