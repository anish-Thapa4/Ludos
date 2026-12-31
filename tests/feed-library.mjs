import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bookmarkLimit,
  edition,
  searchStories,
  storyLibrary,
} from "../src/utils/feedLibrary.mjs";

const article = {
  url: "https://www.espn.com/soccer/story/_/id/123/test",
  headline: "PSG agree deal with Álvaro",
  category: "Team news",
  published: "2026-12-24T18:00:00Z",
  teamIds: ["364"],
};
const other = {
  ...article,
  headline: "Injury update",
  published: "2026-12-25T12:00:00Z",
  url: article.url + "-2",
  teamIds: ["123"],
};

test("feed combines clubs by alias and tag, excludes future stories and deduplicates the full edition", () => {
  const news = {
    a: [article, other],
    b: [article, { ...other, url: other.url + "-3", published: "2027-01-01" }],
  };
  const now = Date.parse("2026-12-26");
  const psg = { name: "Paris Saint-Germain", id: "99" };
  const team = { name: "Liverpool", id: "364" };
  assert.deepEqual(edition(news, [psg], now), [article]);
  assert.deepEqual(edition(news, [team], now), [article]);
  assert.deepEqual(edition(news, [psg, team], now), [article]);
  assert.deepEqual(edition(news, [], now), [other, article]);
});

test("bookmark storage strips tags and invalid links, deduplicates and bounds both lists independently", () => {
  assert.deepEqual(storyLibrary(null), { saved: [], read: [] });
  const invalid = [
    null,
    "javascript:x",
    "https://www.espn.com.example.org/soccer/story/1",
  ];
  const valid = Array.from({ length: 215 }, (_, i) => article.url + "-" + i);
  const raw = [...invalid, ...valid, ...valid];
  const stored = storyLibrary({
    saved: [
      null,
      { ...article, published: "not a date" },
      { ...article, headline: {} },
      article,
      article,
      ...raw.map((url) => ({ ...article, url })),
    ],
    read: [valid[0], ...raw],
  });
  assert.deepEqual(stored.read, valid.slice(0, 200));
  assert.equal(stored.saved.length, bookmarkLimit);
  assert.deepEqual(
    stored.saved.map(({ url }) => url),
    [article.url, ...valid.slice(0, bookmarkLimit - 1)],
  );
  assert.equal(stored.saved[0].headline, article.headline);
  assert(!("teamIds" in stored.saved[0]));
  assert.deepEqual(storyLibrary(stored), stored);
});

test("headline search also matches translated categories and ignores case, accents and term order", () => {
  const find = (query) =>
    searchStories([article, other], query, () => "Équipes");
  assert.deepEqual(find("  ALVARO PSG   "), [article]);
  assert.deepEqual(find("team alvaro"), [article]);
  assert.deepEqual(find("equipes psg"), [article]);
  assert.deepEqual(find(" "), [article, other]);
  assert.deepEqual(find("psg update"), []);
});
