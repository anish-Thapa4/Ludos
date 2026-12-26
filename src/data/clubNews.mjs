const aliases = {
  "Manchester United": ["Man United", "Man Utd"],
  "Manchester City": ["Man City"],
  "Paris Saint-Germain": ["PSG"],
  "Bayern Munich": ["Bayern"],
  "Tottenham Hotspur": ["Spurs", "Tottenham"],
  Internazionale: ["Inter Milan"],
};
const normalize = (text) =>
  " " +
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim() +
  " ";

/**
 * @param {import("./types").Club} club
 * @param {Record<string,import("./types").Story[]>} news
 * @param {number} now
 */
export function clubNews(club, news, now) {
  const names = [club.name, ...(aliases[club.name] ?? [])].map(normalize);
  const seen = new Set();
  return Object.values(news)
    .flat()
    .filter(({ headline, url, published, teamIds }) => {
      const time = Date.parse(published);
      if (
        !headline ||
        !/^https:\/\/www\.espn\.com\/soccer\/story\//.test(url) ||
        seen.has(url) ||
        !Number.isFinite(time) ||
        time > now
      )
        return false;
      if (
        !teamIds?.includes(club.id) &&
        !names.some((name) => normalize(headline).includes(name))
      )
        return false;
      seen.add(url);
      return true;
    })
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
}
