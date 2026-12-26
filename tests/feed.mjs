import assert from "node:assert/strict";
import { clubNews } from "../src/data/clubNews.mjs";
const club = { id: "359", name: "Arsenal" };
const story = {
  headline: "Arsenal’s season",
  published: "2026-01-01",
  url: "https://www.espn.com/soccer/story/1",
};
const tagged = {
  ...story,
  headline: "Transfer roundup",
  teamIds: ["359"],
  published: "2026-01-02",
  url: story.url + "2",
};
assert.deepEqual(
  clubNews(
    club,
    {
      a: [story, tagged],
      b: [
        story,
        { ...story, url: "https://example.com/" },
        { ...story, headline: "Arsenals", url: story.url + "3" },
      ],
    },
    Date.UTC(2026, 1),
  ),
  [tagged, story],
);
assert.deepEqual(clubNews(club, { a: [story] }, 0), []);
