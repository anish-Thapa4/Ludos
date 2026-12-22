import * as standing from "../src/data/stats.mjs";
import { competitionPath } from "../src/data/routes.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  codes,
  leagues,
  european,
  cups,
  seasonYears,
  fileName,
} from "../src/data/competitions.mjs";
import { unpack } from "../src/data/pack.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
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
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const base = server.resolvedUrls.local[0];
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.clock.setFixedTime(new Date(read("snapshots/fra.1.json").updated));
  const button = (name) =>
    page
      .getByRole("button", {
        name: [
          "Season",
          "Choose a league",
          "Choose a cup",
          "European competitions",
        ].includes(name)
          ? new RegExp("^" + name + ",")
          : name,
        exact: true,
      })
      .first();
  const choose = async (label, option) => {
    await button(label).click();
    await page.getByRole("option", { name: option }).click();
  };
  const show = async (file) => {
    await page.goto(base + file, { waitUntil: "domcontentloaded" });
    await button("Season").waitFor();
  };
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await page.screenshot({ path: "/tmp/test" + name + ".png" });
  };
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async ({ url }) => {
        document.body.dataset.shareUrl = url;
      },
    });
  });
  await show(competitionPath(5, current - 1, true));
  await page.locator(".tie").first().waitFor();
  assert(
    requests.some((path) =>
      path.includes("/archive/" + (current - 1) + "/eng.fa.json"),
    ),
  );
  assert(
    !requests.some((path) =>
      /current\/(?!directory)|assets\/(Home|Leagues|Stats|MyClubs|Learn|About)-/.test(
        path,
      ),
    ),
  );
  await button("Share").click();
  assert.equal(
    await page.locator("body").getAttribute("data-share-url"),
    page.url(),
  );
  await show(fileName(15, current));
  assert.equal(await page.locator(".row").count(), 18);
  await page.getByPlaceholder("Find a team").fill("psg");
  assert.equal(await page.locator(".row").count(), 1);
  await page.getByPlaceholder("Find a team").fill("");
  await button("Season").click();
  assert.equal(await page.getByRole("option").count(), 6);
  await shot("Season");
  await page.getByRole("option", { name: /2021/ }).click();
  await page.locator(".row").nth(19).waitFor({ state: "attached" });
  assert(page.url().endsWith("leagues/ligue-1/2021-22/"));
  assert.equal(await button("Fixtures").count(), 0);
  await shot("Ligue");
  await page.goBack();
  await button("Fixtures").waitFor();
  await page.goForward();
  await page.locator(".row").nth(19).waitFor({ state: "attached" });
  await button("Results").click();
  await page.locator(".match").first().waitFor();
  await shot("ArchiveResults");
  await button("Table").click();
  await choose("Choose a league", /Champions League/);
  await page.locator(".group-label").nth(7).waitFor();
  assert.equal(await page.locator(".row").count(), 32);
  await page.setViewportSize({ width: 320, height: 760 });
  await shot("Groups");
  await button("Cups").click();
  await page.locator(".bracket").waitFor();
  await choose("Choose a cup", /FA Cup/);
  await page.getByText(/Winners: Liverpool/).waitFor();
  await shot("ArchiveCup");
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(fileName(15, 2025));
  await page.locator(".row").first().waitFor();
  await shot("FranceDesktop");
  await choose("Season", new RegExp(String(current)));
  await page.locator(".games .match-tools").nth(1).waitFor();
  await shot("FranceCurrent");
  await page.setViewportSize({ width: 800, height: 900 });
  await shot("Medium");
  await choose("European competitions", /Europa League/);
  await page.locator(".row").nth(35).waitFor({ state: "attached" });
  assert(page.url().endsWith(competitionPath(16, current)));
  await shot("Europa");
  await choose("European competitions", /Conference League/);
  await page
    .locator(".league-title h1")
    .filter({ hasText: "Conference League" })
    .waitFor();
  await page.setViewportSize({ width: 1440, height: 950 });
  await shot("Conference");
  assert.equal(await page.locator(".bracket").count(), 0);
  await page.locator(".knockout-link").click();
  await page.locator(".bracket").waitFor();
  assert(page.url().endsWith(competitionPath(17, current, true)));
  await page.goBack();
  await page.locator(".league-tabs").waitFor();
  await page
    .locator(".league-tabs")
    .getByText("Ligue 1", { exact: true })
    .click();
  await page.locator(".row .standing-toggle").first().click();
  await page.locator(".expanded").waitFor();
  await shot("NewDetails");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".expanded").scrollIntoViewIfNeeded();
  await shot("NewMobile");
  await button("Recent results").click();
  await shot("NewMobileResults");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await shot("Footer");
  await show(competitionPath(18, current, true));
  await page.locator(".tie img").first().waitFor();
  await shot("CoupeFrance");
  await choose("Season", /2024/);
  await page.getByText(/Winners/).waitFor();
  await choose("Choose a cup", /Trophée des Champions/);
  await page.locator(".tie").first().waitFor();
  assert(page.url().endsWith(competitionPath(19, 2024, true)));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".tie").first().waitFor();
  await page.locator(".cup-final").waitFor();
  await shot("FrenchShield");
  await page.goto(base + "about/", { waitUntil: "domcontentloaded" });
  await page.locator(".about h1").waitFor();
  assert.equal(await page.title(), "About Ludos");
  await shot("AboutPhone");
  await page.setViewportSize({ width: 1440, height: 960 });
  await shot("AboutWide");
  await page.getByRole("link", { name: "Explore leagues" }).click();
  await page.locator(".row").first().waitFor();
  assert(page.url().includes("/leagues/"));
  await button("Stats").click();
  const teamLink = page.locator(".rank-club").nth(2);
  const teamPath = await teamLink.getAttribute("href");
  await teamLink.click();
  const club = await page.locator(".profile-heading h1").innerText();
  assert(page.url().endsWith(teamPath));
  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await page.locator(".profile-heading h1").innerText(), club);
  assert((await page.title()).includes(club));
  assert(
    (await page.locator('link[rel="canonical"]').getAttribute("href")).endsWith(
      teamPath,
    ),
  );
  await page.setViewportSize({ width: 320, height: 740 });
  await button("Settings").click();
  await shot("CompactPreferences");
  await button("Matches").click();
  await button("5 min").click();
  await button("1").click();
  await button("Fixtures first").click();
  await shot("MatchOptions");
  await button("General").click();
  await page.getByRole("switch", { name: /Recent form/ }).click();
  await page.keyboard.press("Escape");
  await show(competitionPath(1, current));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator(".match-panel").nth(1).waitFor();
  assert.equal(await page.locator(".match-date").count(), 0);
  assert(
    !(await page.locator(".row .columns .form-column").first().isVisible()),
  );
  assert(
    (await page.locator(".match-tools").last().boundingBox()).y <
      (await page.locator(".match-tools").first().boundingBox()).y,
  );
  assert(
    (
      await page.locator(".reminder-action").first().getAttribute("aria-label")
    ).includes("5 minutes"),
  );
  assert(
    await page
      .locator(".row .columns")
      .first()
      .evaluate(
        (row) =>
          row.scrollWidth <= row.clientWidth + 1 &&
          row.lastElementChild.getBoundingClientRect().bottom <=
            row.getBoundingClientRect().bottom + 1,
      ),
  );
  await shot("FixturesFirst");
  assert.deepEqual(errors, []);
  console.log(
    "Season controls, deep links, browser history and responsive layouts passed",
  );
} finally {
  await browser.close();
  await server.close();
}
