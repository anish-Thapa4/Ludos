// Check the build output without a browser, including archives and canonical URLs.
import * as standing from "../src/data/stats.mjs";
import { competitionPath } from "../src/data/routes.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  codes,
  leagues,
  european,
  mls,
  northAmerica,
  cups,
  seasonYears,
} from "../src/data/competitions.mjs";
import { unpack } from "../src/data/pack.mjs";
const read = (file) => JSON.parse(fs.readFileSync(file));
const current = read("snapshots/eng.1.json").year;
const sitemap = fs.readFileSync("dist/sitemap.xml", "utf8");
// Check the actual files crawlers and social previews receive, before React runs.
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const site = urls[0];
assert.equal(new Set(urls).size, urls.length);
assert(!urls.includes(site + "my-clubs/"));
assert(
  urls.some(
    (url) => url.startsWith(site + "stats/") && url !== site + "stats/",
  ),
);
const previewImage = fs.readFileSync("dist/ludos-preview.png");
assert.equal(previewImage.toString("ascii", 1, 4), "PNG");
assert.equal(previewImage.readUInt32BE(16), 1200);
assert.equal(previewImage.readUInt32BE(20), 630);
const competitionCards = new Set([
  ...leagues.map((i) => competitionPath(i, current)),
  ...cups.map((i) => competitionPath(i, current, true)),
]);
const images = new Set();
for (const url of urls) {
  assert(url.startsWith(site));
  const html = fs.readFileSync(
    "dist/" + url.slice(site.length) + "index.html",
    "utf8",
  );
  assert(
    html.includes(
      'rel="canonical" data-root="' + site + '" href="' + url + '"',
    ),
    url,
  );
  assert(html.includes('property="og:url" content="' + url + '"'), url);
  const path = url.slice(site.length);
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert(image?.startsWith(site), url);
  assert(/property="og:image:alt" content="[^"]+"/.test(html), url);
  if (competitionCards.has(path) || /^stats\/.+\/$/.test(path)) {
    assert(image.startsWith(site + "cards/"), url);
    assert(!images.has(image), url);
    images.add(image);
    const file = fs.readFileSync("dist/" + image.slice(site.length));
    assert.equal(file.toString("ascii", 1, 4), "PNG");
    assert.equal(file.readUInt32BE(16), 1200);
    assert.equal(file.readUInt32BE(20), 630);
  } else assert.equal(image, site + "ludos-preview.png", url);
  if (!path || path.startsWith("leagues/"))
    assert(/name="description" content="[^"]*soccer/i.test(html), url);
  assert(
    html.includes('name="twitter:card" content="summary_large_image"'),
    url,
  );
}
console.log(
  "Verified sitemap, canonical links and share metadata for",
  urls.length,
  "public pages",
);
assert.equal(images.size, fs.readdirSync("dist/cards").length);
let count = 0;
for (const [id, code] of codes.entries()) {
  for (const year of seasonYears(current)) {
    if (northAmerica.includes(id) && year < 2026) continue;
    if (code === "friendly.emirates_cup" && year === 2021) continue;
    const feed =
      year === current
        ? read("snapshots/" + code + ".json")
        : unpack(read("dist/archive/" + year + "/" + code + ".json"));
    assert.equal(feed.year, year);
    assert(feed.games.length > 0);
    for (const game of feed.games) {
      assert(
        game.teams.length === 2 && game.teams.every((t) => t.id && t.name),
      );
      if (year !== current) assert(game.done);
    }
    if (leagues.includes(id)) {
      for (const team of feed.table) {
        const games = feed.games.filter(
          (g) =>
            g.done &&
            g.teams.some((t) => t.id === team.id) &&
            g.round !== "relegation-playoff" &&
            (id !== mls || g.round === "regular-season") &&
            (!european.includes(id) ||
              ["league-phase", "group-stage"].includes(g.round)),
        );
        assert.equal(
          games.length,
          Number(standing.played(team)),
          code + year + team.name,
        );
        const record = games.reduce(
          (totals, g) => {
            const [a, b] =
              g.teams[0].id === team.id ? g.teams : g.teams.toReversed();
            totals[a.win ? 0 : b.win ? 2 : 1]++;
            totals[3] += Number(a.score);
            totals[4] += Number(b.score);
            return totals;
          },
          [0, 0, 0, 0, 0],
        );
        assert.deepEqual(
          record,
          standing.record(team).map(Number),
          code + year + team.name,
        );
      }
    }
    for (const knockout of [false, true]) {
      if (!(knockout ? cups : leagues).includes(id)) continue;
      const file = competitionPath(id, year, knockout);
      const html = fs.readFileSync("dist/" + file + "index.html", "utf8");
      assert(sitemap.includes("/" + file + "</loc>"));
      assert(
        html.includes('rel="canonical"') &&
          html.includes('property="og:title"') &&
          html.includes("<h1>"),
      );
      if (!knockout) assert(html.includes("<table>"));
      count++;
    }
  }
}
console.log("Verified records and static HTML for", count, "competition pages");
assert(urls.includes(site + "sources/"));
assert(urls.includes(site + "planner/"));
assert(
  fs
    .readFileSync("dist/404.html", "utf8")
    .includes('href="' + new URL(site).pathname + '"'),
);
assert(!urls.includes(site + "feed/") && fs.existsSync("dist/feed/index.html"));
