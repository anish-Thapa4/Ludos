import { checkWidth } from "./browser/width.mjs";
// Verify season selection, deep links and browser history in the built app.
import { competitionPath } from "../src/data/routes.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileName } from "../src/data/competitions.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
const read = (file) => JSON.parse(fs.readFileSync(file));
const current = read("snapshots/eng.1.json").year;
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
          "Kickoff reminders",
          "Matchdays per list",
        ].includes(name)
          ? new RegExp("^" + name + ",")
          : name,
        exact: true,
      })
      .first();
  const choose = async (label, option) => {
    await button(label).click();
    await page
      .getByRole("option", {
        name: option,
        exact: ["Kickoff reminders", "Matchdays per list"].includes(label),
      })
      .click();
  };
  const show = async (file) => {
    await page.goto(base + file, { waitUntil: "domcontentloaded" });
    await button("Season").waitFor();
  };
  const checkLayout = (view) => checkWidth(page, view);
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
  await checkLayout("Season");
  await page.getByRole("option", { name: /2021/ }).click();
  await page.locator(".row").nth(19).waitFor({ state: "attached" });
  assert(page.url().endsWith("leagues/ligue-1/2021-22/"));
  assert.equal(await button("Fixtures").count(), 0);
  await checkLayout("Ligue");
  await page.goBack();
  await button("Fixtures").waitFor();
  await page.goForward();
  await page.locator(".row").nth(19).waitFor({ state: "attached" });
  await button("Results").click();
  await page.locator(".match").first().waitFor();
  await checkLayout("ArchiveResults");
  await button("Table").click();
  await choose("Choose a league", /Champions League/);
  await page.locator(".group-label").nth(7).waitFor();
  assert.equal(await page.locator(".row").count(), 32);
  await page.setViewportSize({ width: 320, height: 760 });
  await checkLayout("Groups");
  await button("Cups").click();
  await page.locator(".bracket").waitFor();
  await choose("Choose a cup", /FA Cup/);
  await page.getByText(/Winners: Liverpool/).waitFor();
  await checkLayout("ArchiveCup");
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(fileName(15, 2025));
  await page.locator(".row").first().waitFor();
  await checkLayout("FranceDesktop");
  await choose("Season", new RegExp(String(current)));
  await page.locator(".games .match-tools").nth(1).waitFor();
  await checkLayout("FranceCurrent");
  await page.setViewportSize({ width: 800, height: 900 });
  await checkLayout("Medium");
  await choose("European competitions", /Europa League/);
  await page.locator(".row").nth(35).waitFor({ state: "attached" });
  assert(page.url().endsWith(competitionPath(16, current)));
  await checkLayout("Europa");
  await choose("European competitions", /Conference League/);
  await page
    .locator(".league-title h1")
    .filter({ hasText: "Conference League" })
    .waitFor();
  await page.setViewportSize({ width: 1440, height: 950 });
  await checkLayout("Conference");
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
  await checkLayout("NewDetails");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".expanded").scrollIntoViewIfNeeded();
  await checkLayout("NewMobile");
  await button("Recent results").click();
  await checkLayout("NewMobileResults");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await checkLayout("Footer");
  await show(competitionPath(18, current, true));
  await page.locator(".tie img").first().waitFor();
  await checkLayout("CoupeFrance");
  await choose("Season", /2024/);
  await page.getByText(/Winners/).waitFor();
  await choose("Choose a cup", /Trophée des Champions/);
  await page.locator(".tie").first().waitFor();
  assert(page.url().endsWith(competitionPath(19, 2024, true)));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".tie").first().waitFor();
  await page.locator(".cup-final").waitFor();
  await checkLayout("FrenchShield");
  await page.goto(base + "about/", { waitUntil: "domcontentloaded" });
  await page.locator(".about h1").waitFor();
  assert.equal(await page.title(), "About Ludos");
  await checkLayout("AboutPhone");
  await page.setViewportSize({ width: 1440, height: 960 });
  await checkLayout("AboutWide");
  await page.getByRole("link", { name: "Explore leagues" }).click();
  await page.locator(".row").first().waitFor();
  assert(page.url().includes("/leagues/"));
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.locator('.welcome-links a[href="./stats/"]').click();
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
  await checkLayout("CompactPreferences");
  await button("Matches").click();
  await choose("Kickoff reminders", "5 min");
  await choose("Matchdays per list", "1");
  await page.getByRole("switch", { name: "Fixtures first" }).click();
  await checkLayout("MatchOptions");
  await button("General").click();
  await page.getByRole("switch", { name: /Recent form/ }).click();
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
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
  await checkLayout("FixturesFirst");
  assert.deepEqual(errors, []);
  console.log(
    "Season controls, deep links, browser history and responsive layouts passed",
  );
} finally {
  await browser.close();
  await server.close();
}
