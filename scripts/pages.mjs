// Generate route HTML, share cards, calendar subscriptions and discovery
// files from the same validated inputs as the browser directory.
import {
  escape,
  link,
  renderPage,
  standings,
  matches,
} from "./static-html.mjs";
import { cardsFor, renderCards } from "./cards.mjs";
import { calendar, calendarPath } from "../src/utils/calendar.mjs";
import { scheduleFor } from "../src/utils/matchday.mjs";
import * as standing from "../src/data/stats.mjs";
import { questions } from "../src/data/learn.mjs";
import * as content from "../src/data/content.mjs";
// Static entry points also work on a project subpath, without server rewrites.
import {
  Page,
  clubPath,
  competitionPath,
  pages,
  pageMeta,
} from "../src/data/routes.mjs";
import fs from "node:fs";
import {
  codes,
  competitionNames,
  cups,
  leagues,
  fileName,
  seasonYears,
  seasonLabel,
  titleFor,
} from "../src/data/competitions.mjs";
import { unpack } from "../src/data/pack.mjs";

const site = new URL(
  (process.env.SITE_URL || "https://anish-thapa4.github.io/Ludos").replace(
    /\/+$/,
    "",
  ) + "/",
);
const template = fs.readFileSync("dist/index.html", "utf8");
const read = (path) => JSON.parse(fs.readFileSync(path));
const current = read("snapshots/eng.1.json").year;
const urls = [];
const links = (ids, knockout) =>
  ids
    .map((id) =>
      link(competitionPath(id, current, knockout), competitionNames[id]),
    )
    .join(" · ");
const directory =
  "<h2>League tables</h2>" +
  links(leagues, false) +
  "<h2>Cup brackets</h2>" +
  links(cups, true);
function write(file, title, description, content, hidden = false) {
  const url = escape(new URL(file, site).href);
  if (!hidden) urls.push(url);
  const card = cards.get(file);

  const html = renderPage({
    template,
    site,
    file,
    url,
    card,
    title,
    description,
    content,
    hidden,
  });
  fs.mkdirSync("dist/" + file, { recursive: true });
  fs.writeFileSync("dist/" + file + "index.html", html);
}
const feeds = codes.map((code) => read("snapshots/" + code + ".json"));
const clubs = new Map(
  leagues.flatMap((id) => feeds[id].table.map((team) => [team.id, team])),
);
const cards = cardsFor(feeds, clubs, current, site);
await renderCards(cards);
console.time("Calendar generation");
fs.mkdirSync("dist/calendars", { recursive: true });
const schedule = scheduleFor(feeds, [...clubs.keys()]);
for (const team of clubs.values()) {
  const file = calendar(schedule, [team], current, site);
  fs.writeFileSync("dist/" + calendarPath(team), file.text);
}
console.timeEnd("Calendar generation");

function pageContent(page) {
  if (page === Page.feed) return link("my-clubs/", "My Clubs");
  if (page === Page.sources) return link("about/", "About Ludos");
  if (page === Page.learn)
    return questions
      .map(([q, a]) => "<h2>" + escape(q) + "</h2><p>" + escape(a) + "</p>")
      .join("");
  if (page === Page.about)
    return [
      content.intro,
      content.purpose,
      content.clubs,
      content.sources,
      content.privacy,
    ]
      .map((p) => "<p>" + escape(p) + "</p>")
      .join("");
  if (page === Page.stats)
    return [...clubs.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((team) => link(clubPath(team), team.name))
      .join(" · ");
  return page === Page.myClubs ? "" : directory;
}
write(
  "",
  "Football Tables, Fixtures & Cup Results | Ludos",
  pageMeta(Page.home).description,
  "<h1>Ludos football tables and results</h1>" + directory,
);
for (const [i] of pages.entries()) {
  if (i === Page.home || i === Page.missing) continue;
  const { path, title, description } = pageMeta(i);
  const list = pageContent(i);
  write(
    path,
    title,
    description,
    "<h1>" +
      escape(i === Page.about ? content.headline : title.split(" | ")[0]) +
      "</h1><p>" +
      escape(description) +
      "</p>" +
      list,
    i === Page.myClubs || i === Page.feed,
  );
}
for (const team of clubs.values()) {
  const { path, title, description } = pageMeta(Page.stats, team);
  const tables = leagues.flatMap((id) => {
    const entry = feeds[id].table.find((t) => t.id === team.id);
    if (!entry) return [];
    return (
      "<p>" +
      link(competitionPath(id, current), competitionNames[id]) +
      " · Position " +
      escape(standing.rank(entry)) +
      " · " +
      escape(standing.points(entry)) +
      " points from " +
      escape(standing.played(entry)) +
      " games</p>"
    );
  });
  const games = feeds
    .flatMap((feed) =>
      feed.games.filter((g) => g.teams.some((t) => t.id === team.id)),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = games
      .filter((g) => g.done)
      .slice(-5)
      .reverse(),
    next = games.filter((g) => !g.done).slice(0, 5);
  write(
    path,
    title,
    description,
    "<h1>" +
      escape(team.name) +
      " · " +
      seasonLabel(current) +
      "</h1>" +
      tables.join("") +
      (recent.length ? "<h2>Latest results</h2>" + matches(recent) : "") +
      (next.length ? "<h2>Upcoming fixtures</h2>" + matches(next) : ""),
  );
}
for (const [knockout, ids] of [
  [false, leagues],
  [true, cups],
]) {
  for (const id of ids) {
    const code = codes[id];
    const years = seasonYears(current).filter(
      (y) =>
        y === current ||
        fs.existsSync("public/archive/" + y + "/" + code + ".json"),
    );
    for (const y of years) {
      const feed =
        y === current
          ? feeds[id]
          : unpack(read("public/archive/" + y + "/" + code + ".json"));
      if (feed.year !== y) throw Error("Inconsistent season for " + code);
      const games = feed.games.filter(
        (g) =>
          !knockout ||
          !["group-stage", "league-phase", "regular-season"].includes(g.round),
      );
      const recent = games
        .filter((g) => g.done)
        .slice(-10)
        .reverse();
      const upcoming = games.filter((g) => !g.done).slice(0, 10);
      const name = competitionNames[id] + " " + seasonLabel(y, id);
      const heading = name + (knockout ? " knockout bracket" : " standings");
      const title = titleFor(id, y, current, knockout);
      const final = recent.find((g) => /^(finals?|20)/.test(g.round));
      const winner = final?.teams.find((t) => t.win);
      const description = knockout
        ? (winner ? winner.name + " won the " + name + ". " : "") +
          "Explore the " +
          name +
          " bracket, round-by-round matches and scores on Ludos."
        : "View the " +
          name +
          (y === current
            ? " soccer table, fixtures"
            : " final soccer standings") +
          " and results. Compare points, goal difference and form for all " +
          feed.table.length +
          " clubs.";
      const content =
        "<h1>" +
        escape(heading) +
        "</h1><p>" +
        escape(description) +
        "</p>" +
        (knockout ? "" : standings(feed.table, clubs)) +
        (recent.length ? "<h2>Results</h2>" + matches(recent) : "") +
        (upcoming.length ? "<h2>Fixtures</h2>" + matches(upcoming) : "") +
        "<h2>Seasons</h2>" +
        years
          .map((year) =>
            link(competitionPath(id, year, knockout), seasonLabel(year, id)),
          )
          .join(" · ") +
        directory;
      const path = competitionPath(id, y, knockout);
      write(path, title, description, content);
      fs.writeFileSync(
        "dist/" + fileName(id, y, knockout),
        `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escape(title)}</title><link rel="canonical" href="${escape(new URL(path, site).href)}"><meta http-equiv="refresh" content="0;url=./${path}">${link(path, heading)}</html>`,
      );
    }
  }
}
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((url) => "<url><loc>" + url + "</loc></url>").join("\n") +
    "\n</urlset>\n",
);
fs.writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " +
    new URL("sitemap.xml", site).href +
    "\n",
);
console.log("Created " + urls.length + " pages and sitemap for " + site.href);
fs.writeFileSync(
  "dist/404.html",
  fs
    .readFileSync("scripts/not-found.html", "utf8")
    .replace("ROOT", escape(site.pathname)),
);
