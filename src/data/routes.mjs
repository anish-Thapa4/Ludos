// Shared by the browser router, static pages and share previews. Keep public paths stable.
import {
  competitionNames,
  leagues,
  cups,
  seasonLabel,
  seasonYears,
  fileName,
  titleFor,
} from "./competitions.mjs";
// These IDs are persisted. Each entry corresponds to a row in pages below.
export const Page = Object.freeze({
  leagues: 0,
  cups: 1,
  learn: 2,
  stats: 3,
  myClubs: 4,
  about: 5,
  home: 6,
  sources: 7,
  missing: 8,
  feed: 9,
  planner: 10,
  international: 11,
});
export const isCompetition = (page) =>
  page === Page.leagues || page === Page.cups;
export const pages = [
  [
    "Leagues",
    "leagues/",
    "League standings, fixtures & results",
    "Browse Major League Soccer, five European domestic leagues and three European competitions, with six seasons of tables and match results.",
  ],
  [
    "Cups",
    "cups/",
    "Football cup brackets & results",
    "Explore knockout rounds, scores and winners in domestic, European and North American cups.",
  ],
  [
    "Learn",
    "learn/",
    "Football rules and standings explained",
    "Interactive lessons in football and statistics help you follow a match, explore positions on the pitch, understand offside, and learn how scores change the table.",
  ],
  [
    "Stats",
    "stats/",
    "Club stats, trophies & fixtures",
    "Compare club honours, league positions and recent form, or find your team’s next match.",
  ],
  [
    "My Clubs",
    "my-clubs/",
    "My Clubs",
    "Save your clubs in this browser and see their upcoming matches and results together.",
  ],
  [
    "About",
    "about/",
    "About Ludos",
    "Learn why Ludos exists, where its football results come from and how it stores your preferences and favourite clubs.",
  ],
  [
    "Home",
    "",
    "Football Tables, Fixtures & Cup Results",
    "Follow your clubs with football (soccer) tables, results and local kickoff times across Europe’s top five leagues and European competitions.",
  ],
  ["Sources", "sources/", "Sources", "Football data, assets and attribution."],
  ["Not found", "404.html", "Page not found", "Unknown address."],
  ["Feed", "feed/", "Club feed", "News for your clubs."],
  [
    "Planner",
    "planner/",
    "Match planner",
    "Browse league and cup matches by date, check for overlapping kickoffs and build a personal watchlist.",
  ],
  [
    "International",
    "international/",
    "International football",
    "Follow the World Cup, regional qualifiers, Nations League and EURO with national team squads, group tables and knockout results.",
  ],
];
export const slug = (name) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const clubPath = (team) =>
  "stats/" +
  slug(team.id === "598" ? "Union Berlin" : team.name) +
  "-" +
  team.id +
  "/";
/**
 * Builds the canonical URL path for a competition season (optionally for its knockout bracket view).
 * @param id Competition index.
 * @param year Season start year.
 * @param [knockout]
 */
export function competitionPath(id, year, knockout = false) {
  return (
    (knockout ? "cups/" : "leagues/") +
    slug(competitionNames[id]) +
    "/" +
    seasonLabel(year, id).replace("–", "-") +
    "/"
  );
}
/**
 * Returns title, description, and canonical path metadata for non-competition routes and club Stats profiles.
 * @param page Page ID from `Page`.
 * @param team Selected club when rendering a Stats profile.
 */
export function pageMeta(page, team) {
  if (team)
    return {
      title: team.name + " | Ludos",
      description:
        "See " +
        team.name +
        " standings, recent scores, upcoming matches and club honours across competitions.",
      path: clubPath(team),
    };
  const [, path, title, description] = pages[page];
  return {
    title:
      page === Page.about
        ? title
        : page === Page.home
          ? "Ludos"
          : pages[page][0] + " | Ludos",
    description,
    path,
  };
}
/**
 * Returns title, description, and canonical path metadata for a league table or cup bracket season.
 * @param id Competition index.
 * @param year Season start year.
 * @param current Active season start year.
 * @param knockout
 */
export function competitionMeta(id, year, current, knockout) {
  const name = competitionNames[id] + " " + seasonLabel(year, id);
  return {
    path: competitionPath(id, year, knockout),
    title: titleFor(id, year, current, knockout),
    description: knockout
      ? "Explore the " +
        name +
        " bracket, round-by-round matches and scores on Ludos."
      : "View the " +
        name +
        (year === current
          ? " soccer table, fixtures"
          : " final soccer standings") +
        " and results. Compare points, goal difference and recent form.",
  };
}
/**
 * Builds the lookup table mapping public directory paths and legacy `.html` filenames to route descriptors.
 * @param current Active season start year.
 * @param available Predicate checking whether an archive exists for `(id, year)`.
 * @param teams Known club entries to register under Stats profile URLs.
 */
export function routeMap(current, available, teams) {
  /** @type {Map<string,{page:number,id?:number,year?:number,club?:string}>} */
  const routes = new Map(pages.map(([, path], page) => [path, { page }]));
  /** @type {[number,number[]][]} */
  const competitions = [
    [Page.leagues, leagues],
    [Page.cups, cups],
  ];
  for (const [page, ids] of competitions) {
    for (const id of ids)
      for (const year of seasonYears(current)) {
        if (!available(id, year)) continue;
        const route = { page, id, year };
        routes.set(competitionPath(id, year, page === Page.cups), route);
        routes.set(fileName(id, year, page === Page.cups), route);
      }
  }
  for (const team of teams)
    routes.set(clubPath(team), { page: Page.stats, club: team.id });
  return routes;
}

export const cardPath = (path) =>
  "cards/" + path.slice(0, -1).replaceAll("/", "-") + ".png";
