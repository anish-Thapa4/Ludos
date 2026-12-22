import { cardsFor, renderCards } from "./cards.mjs";
import { calendar, calendarPath } from "../src/utils/calendar.mjs";
import { scheduleFor } from "../src/utils/matchday.mjs";
import * as standing from "../src/data/stats.mjs";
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
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const urls = [];
const link = (file, text) =>
  '<a href="./' + file + '">' + escape(text) + "</a>";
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
  const meta =
    "<title>" +
    escape(title) +
    "</title>\n" +
    '<meta name="description" content="' +
    escape(description) +
    '">\n' +
    '<meta name="robots" content="' +
    (hidden ? "noindex" : "index") +
    ',follow">\n' +
    '<link rel="canonical" data-root="' +
    escape(site.href) +
    '" href="' +
    url +
    '">\n' +
    '<meta property="og:site_name" content="Ludos">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:image" content="' +
    escape(new URL(card?.image ?? "ludos-preview.png", site).href) +
    '">\n' +
    '<meta property="og:image:width" content="1200">\n' +
    '<meta property="og:image:height" content="630">\n' +
    '<meta property="og:image:alt" content="' +
    escape(
      card?.alt ??
        "Ludos — Your matchday. Football tables, fixtures and results.",
    ) +
    '">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta property="og:title" content="' +
    escape(title) +
    '">\n' +
    '<meta property="og:description" content="' +
    escape(description) +
    '">\n' +
    '<meta property="og:url" content="' +
    url +
    '">';
  const base = "../".repeat(file.split("/").filter(Boolean).length) || "./";
  const html = template
    .replace('<base href="./"', '<base href="' + base + '"')
    .replace(/<title>.*?<\/title>/, () => meta)
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root"><main class="static-page">' +
        content +
        "<nav>" +
        pages.map(([name, url]) => link(url, name)).join(" · ") +
        "</nav></main></div>",
    );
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
function standings(table) {
  return Object.entries(Object.groupBy(table, (t) => t.group || "Standings"))
    .map(
      ([name, teams]) =>
        "<h2>" +
        escape(name) +
        "</h2><table><thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>" +
        teams
          .map(
            (t) =>
              "<tr>" +
              [
                standing.rank(t),
                t.name,
                standing.played(t),
                standing.goalDifference(t),
                standing.points(t),
              ]
                .map(
                  (v, i) =>
                    "<td>" +
                    (i === 1 && clubs.has(t.id)
                      ? link(clubPath(clubs.get(t.id)), v)
                      : escape(v)) +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table>",
    )
    .join("");
}
function matches(games) {
  return games
    .map(
      (g) =>
        "<p>" +
        escape(
          g.date.slice(0, 10) +
            " · " +
            (g.done
              ? "FT"
              : g.state === "live"
                ? "LIVE " + (g.detail || "")
                : g.status ||
                  (g.timeTBD ? "TBD" : g.date.slice(11, 16) + " UTC")),
        ) +
        " · " +
        escape(
          g.teams
            .map(
              (t) =>
                t.name + (g.done || g.state === "live" ? " " + t.score : ""),
            )
            .join(" – "),
        ) +
        "</p>",
    )
    .join("");
}
write(
  "",
  "Football Tables, Fixtures & Cup Results | Ludos",
  pageMeta(Page.home).description,
  "<h1>Ludos football tables and results</h1>" + directory,
);
for (const [i] of pages.entries()) {
  if (i === Page.home) continue;
  const { path, title, description } = pageMeta(i);
  const list =
    i === Page.learn
      ? content.questions
          .map(([q, a]) => "<h2>" + escape(q) + "</h2><p>" + escape(a) + "</p>")
          .join("")
      : i === Page.about
        ? [
            content.intro,
            content.purpose,
            content.clubs,
            content.sources,
            content.privacy,
          ]
            .map((p) => "<p>" + escape(p) + "</p>")
            .join("")
        : i === Page.stats
          ? [...clubs.values()]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((team) => link(clubPath(team), team.name))
              .join(" · ")
          : i === Page.myClubs
            ? ""
            : directory;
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
    i === Page.myClubs,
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
          ? read("snapshots/" + code + ".json")
          : unpack(read("public/archive/" + y + "/" + code + ".json"));
      if (feed.year !== y) throw Error("Inconsistent season for " + code);
      const games = feed.games.filter(
        (g) => !knockout || !["group-stage", "league-phase"].includes(g.round),
      );
      const recent = games
        .filter((g) => g.done)
        .slice(-10)
        .reverse();
      const upcoming = games.filter((g) => !g.done).slice(0, 10);
      const name = competitionNames[id] + " " + seasonLabel(y);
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
        (knockout ? "" : standings(feed.table)) +
        (recent.length ? "<h2>Results</h2>" + matches(recent) : "") +
        (upcoming.length ? "<h2>Fixtures</h2>" + matches(upcoming) : "") +
        "<h2>Seasons</h2>" +
        years
          .map((year) =>
            link(competitionPath(id, year, knockout), seasonLabel(year)),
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
