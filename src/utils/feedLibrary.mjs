import { clubNews } from "../data/clubNews.mjs";

export const bookmarkLimit = 50;

const validLink = (url) =>
  typeof url === "string" &&
  url.length <= 1024 &&
  /^https:\/\/www\.espn\.com\/soccer\/story\/[^\s]+$/.test(url);

function validStory(story, now) {
  return (
    validLink(story?.url) &&
    typeof story.headline === "string" &&
    story.headline.trim() &&
    story.headline.length <= 512 &&
    typeof story.category === "string" &&
    story.category.length <= 64 &&
    typeof story.published === "string" &&
    story.published.length <= 40 &&
    Date.parse(story.published) <= now
  );
}

function uniqueStories(stories, now) {
  const unique = new Map();
  for (const story of stories)
    if (validStory(story, now) && !unique.has(story.url))
      unique.set(story.url, story);
  return [...unique.values()];
}

// Bookmark just enough to reopen a story after the next scheduled edition.
export function storyLibrary(value) {
  const saved = Array.isArray(value?.saved) ? value.saved : [];
  const read = Array.isArray(value?.read) ? value.read : [];
  return {
    saved: uniqueStories(saved, Infinity)
      .slice(0, bookmarkLimit)
      .map(({ url, headline, category, published }) => ({
        url,
        headline,
        category,
        published,
      })),
    read: [...new Set(read.filter(validLink))].slice(0, 200),
  };
}

export function edition(news, teams, now) {
  const matches = teams.length
    ? teams.flatMap((team) => clubNews(team, news, now))
    : Object.values(news).flat();
  return uniqueStories(matches, now).sort(
    (a, b) => Date.parse(b.published) - Date.parse(a.published),
  );
}

const normalize = (text) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export function searchStories(stories, query, translate) {
  const terms = normalize(query).trim().split(/\s+/);
  return stories.filter(({ headline, category }) => {
    const text = normalize([headline, category, translate(category)].join(" "));
    return terms.every((term) => text.includes(term));
  });
}
