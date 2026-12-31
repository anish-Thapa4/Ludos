// Home onboarding, club tracking and navigation across the main dashboard views.
import { dismissDialog } from "./browser/assertions.mjs";
import { checkRecovery } from "./browser/recovery.mjs";
import { LESSONS } from "../src/data/learn.mjs";
import { checkPlanner } from "./browser/planner.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { competitionPath } from "../src/data/routes.mjs";
import feed from "../snapshots/ger.1.json" with { type: "json" };

const now = feed.updated;
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
const errors = [];
async function visit(
  path = "",
  state,
  locale = "en-US",
  serviceWorkers = "allow",
) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 760 },
    reducedMotion: "reduce",
    serviceWorkers,
    locale,
  });
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date(now));
  page.on("pageerror", (e) => errors.push(e.message));
  if (state)
    await page.addInitScript((data) => {
      if (!localStorage.ludos)
        localStorage.ludos =
          typeof data === "string" ? data : JSON.stringify(data);
    }, state);
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  return page;
}
const button = (p, name) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.ludos));
async function layout(p, name) {
  await p.evaluate(() => document.fonts.ready);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name,
  );
  // Filtering can shrink the page and restore the full nav on the next scroll event.
  const nav = p.locator("nav.forma-nav button");
  try {
    await p.waitForFunction(() => {
      const buttons = [...document.querySelectorAll("nav.forma-nav button")];
      return (
        buttons.length === 4 &&
        buttons.every((b) => b.scrollWidth <= b.clientWidth + 1)
      );
    });
  } catch (error) {
    const widths = await nav.evaluateAll((buttons) =>
      buttons.map((b) => [b.innerText, b.scrollWidth, b.clientWidth]),
    );
    throw new Error(name + " nav: " + JSON.stringify(widths), { cause: error });
  }
  await p.screenshot({ path: "/tmp/ludos-" + name + ".png" });
}
try {
  const p = await visit();
  await p.locator(".start-clubs").waitFor();
  await button(p, /^Preview league, Premier League/).waitFor();
  assert.equal(await p.locator(".club-grid button:visible").count(), 6);
  await layout(p, "start");
  await p.setViewportSize({ width: 1440, height: 900 });
  await layout(p, "wide");
  const settings = button(p, "Settings");
  const sweep = () =>
    settings.evaluate(
      (el) => getComputedStyle(el, "::before").transitionDuration,
    );
  assert.equal(await sweep(), "0s");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await settings.hover();
  assert.equal(await sweep(), "0.55s, 0.36s");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.evaluate(() => scrollTo(0, 0));
  await p.setViewportSize({ width: 360, height: 760 });
  await p.getByPlaceholder("Find your club").fill("Bayern München");
  await button(p, /^Bayern Munich Bundesliga/).press("Enter");
  await p.getByText("Bayern Munich added to My Clubs").waitFor();
  await button(p, /^Preview league, Bundesliga/).waitFor();
  assert.equal(await p.locator(".nav-count").innerText(), "1");
  await button(p, /See my matchday/).click();
  await p.locator(".personal-day").waitFor();
  await layout(p, "personal");
  assert.match(await p.locator(".feature").innerText(), /Bayern Munich/);
  assert.match(await p.locator(".feature-time").innerText(), /AM|PM/);
  await p.locator(".home-headlines").waitFor();
  assert(
    await p.evaluate(() => {
      const headline = document
        .querySelector(".home-headlines")
        .getBoundingClientRect();
      const matchday = document
        .querySelector(".personal-day")
        .getBoundingClientRect();
      const feature = document
        .querySelector(".feature")
        .getBoundingClientRect();
      return headline.bottom <= matchday.top && feature.bottom <= innerHeight;
    }),
  );
  assert(await p.locator(".last-score").isVisible());
  assert.equal(await p.locator(".demo-row[data-followed=true]").count(), 1);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator(".personal-day").waitFor();
  assert.equal(await p.locator(".start-clubs").count(), 0);
  await button(p, "Cups").click();
  await button(p, /^Choose a cup, DFB-Pokal/).waitFor();
  await button(p, "My Clubs").click();
  await button(p, "Track a club").click();
  const dialog = p.getByRole("dialog");
  assert.equal(
    await dialog.locator("h4").last().innerText(),
    "European competitions only",
  );
  assert.equal(await dialog.locator("h4").first().innerText(), "Popular clubs");
  assert.equal(await button(dialog, /^Arsenal Premier League/).count(), 1);
  await button(dialog, /^Arsenal Premier League/).click();
  await dialog.locator(".forma-notice").waitFor();
  await p.screenshot({ path: "/tmp/ludos-notice.png" });
  await dialog.getByText("Arsenal added to My Clubs").waitFor();
  await button(dialog, "View").click();
  await button(p, /^(View more|Show less) · Arsenal$/).click();
  await button(p, "Make Arsenal primary").click();
  await button(p, "Remove Arsenal").click();
  await button(p, "Undo").click();
  assert.equal((await stored(p)).primaryClub, "359");
  await layout(p, "clubs");
  await button(p, /^(View more|Show less) · Arsenal$/).click();
  const breakdown = p.locator(".club-breakdown");
  await button(breakdown, "Cups").click();
  const arsenalCup = p
    .locator(".favorite")
    .first()
    .locator(".club-cups a")
    .filter({ hasText: "FA Cup" });
  assert.equal(
    await arsenalCup.getAttribute("href"),
    competitionPath(5, feed.year, true),
  );
  assert.match(await arsenalCup.innerText(), /Third Round.*Bradford City/);
  await button(breakdown, "Stats").click();
  await p.locator(".favorite .record-bar").waitFor();
  await layout(p, "detail");
  await button(breakdown, "Matches").click();
  await button(p, "Recent results").click();
  await p.locator(".favorite .recent-games").waitFor();
  await button(p, /^(View more|Show less) · Arsenal$/).click();
  await button(p, /^Show schedule for Arsenal/).click();
  await button(p, /Filter Up next by club, Arsenal/).waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await button(p, "Home").click();
  await button(p, /Preview league, Premier League/).waitFor();
  assert.match(await p.locator(".feature").innerText(), /Arsenal/);
  await p.setViewportSize({ width: 1280, height: 900 });
  await layout(p, "personal-wide");
  await p
    .locator("footer")
    .getByRole("link", { name: "Learn", exact: true })
    .click();
  await p.locator(".learn-hero").waitFor();
  await layout(p, "learn");
  await p.setViewportSize({ width: 360, height: 760 });
  await layout(p, "learn-mobile");
  assert.equal(await p.locator(".learn-row").count(), LESSONS.length);
  assert.match(
    await p.locator(".learn-hero .btn.primary").innerText(),
    /Start: How a match works|Continue:/,
  );
  await button(p, "Positions & formations").click();
  const pitch = p.getByRole("group", { name: "Starting eleven" });
  await pitch.waitFor();
  for (const shape of ["4–4–2", "4–2–3–1", "4–3–3", "3–5–2"]) {
    await button(p, shape).click();
    assert.equal(await pitch.locator("button").count(), 11);
  }
  await button(pitch, /Wing-back/)
    .first()
    .click();
  assert.equal(await p.locator(".role-copy h3").innerText(), "Wing-back");
  await p.screenshot({ path: "/tmp/ludos-formation.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 360, height: 760 });
  await p.evaluate(() => scrollTo(0, 0));
  await p.getByRole("button", { name: "Home", exact: true }).click();
  await p.locator('.welcome-links a[href="./stats/"]').click();
  await p.locator(".stats-tools").waitFor();
  await layout(p, "stats");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const sort = p.locator(".sort-direction");
  for (const direction of ["fewest", "most"]) {
    assert.equal(
      await sort.getAttribute("aria-label"),
      "Sort " + direction + " first",
    );
    await sort.click();
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByPlaceholder("Find a club").focus();
  await button(p.locator(".club-shortcuts"), "Arsenal").click();
  await p.locator(".honours .club-cups").getByText("FA Cup").waitFor();
  await p.getByPlaceholder("Find a club").fill("Arsenal");
  for (const [label, amount] of [
    ["Domestic cups", 14],
    ["Europa League", 0],
    ["Champions League", 0],
  ]) {
    await button(p, /^Rank by,/).click();
    await p
      .getByRole("option", { name: label, exact: true })
      .and(p.locator("button"))
      .click();
    assert.equal(await p.locator(".rank-grid b").innerText(), String(amount));
  }
  await button(p, "Filters").click();
  await button(p, /Minimum trophy wins/).click();
  await p.getByRole("option", { name: "1+ wins", exact: true }).click();
  await p.getByText("No matching clubs.").waitFor();
  await button(p, "Reset search").click();
  await p.getByPlaceholder("Find a club").fill("ucl Bayern");
  await p.locator(".rank-grid").filter({ hasText: "Bayern Munich" }).waitFor();
  await p.evaluate(() => window.scrollTo(0, 0));
  await layout(p, "filtered");
  await p.getByPlaceholder("Find a club").press("Enter");
  await p
    .locator(".profile-heading h1")
    .filter({ hasText: "Bayern Munich" })
    .waitFor();
  await p.close();

  const empty = await visit("my-clubs/", {
    preferences: { design: "Frosted" },
    theme: 2,
  });
  await empty.locator(".club-grid").waitFor();
  await layout(empty, "empty-dark");
  await button(empty, "Settings").click();
  await button(empty, /^Club search,/).click();
  await empty.getByRole("option", { name: "By league" }).click();
  await dismissDialog(empty);
  await empty.reload({ waitUntil: "domcontentloaded" });
  await button(empty, /^Browse by league,/).click();
  await empty.getByRole("option", { name: "Bundesliga", exact: true }).click();
  await layout(empty, "empty-league");
  await button(empty, "Track a club").click();
  const picker = empty.getByRole("dialog");
  await picker.locator("h4").first().waitFor();
  assert.equal(
    await picker.locator("h4").first().innerText(),
    "Premier League",
  );
  await button(picker, /^Arsenal Premier League/).click();
  await button(picker, "View").click();
  await button(empty, /^(View more|Show less) · Arsenal$/).click();
  await button(empty, "Remove Arsenal").click();
  await empty.screenshot({ path: "/tmp/ludos-undo.png" });
  await button(empty, "Undo").click();
  await button(empty, /^(View more|Show less) · Arsenal$/).click();
  await button(empty.locator(".club-breakdown"), "Cups").click();
  await empty.locator(".club-cups a").filter({ hasText: "FA Cup" }).click();
  await button(empty, /^Choose a cup, FA Cup/).waitFor();
  await empty.close();

  const skip = await visit();
  await button(skip, "Just exploring").click();
  await skip.reload({ waitUntil: "domcontentloaded" });
  await skip.locator(".overview").waitFor();
  assert.equal(await skip.locator(".start-clubs").count(), 0);
  await button(skip, "Standings").click();
  await button(skip, "Follow Arsenal").click();
  await button(skip, "View").click();
  await skip.locator(".favorite").waitFor();
  await skip.getByRole("link", { name: /Ludos\s*About/ }).click();
  await skip.locator(".about-hero").waitFor();
  assert.equal(
    await skip.locator(".brand-home img").getAttribute("src"),
    "./football.svg",
  );
  await skip.close();

  for (const design of ["Classic", "Frosted", "Terrace"]) {
    for (const theme of [1, 2]) {
      const page = await visit(
        "",
        {
          theme,
          preferences: { design, hour12: false },
          trackedClubs: ["132"],
          "view.league": 15,
          "view.cup": 11,
          clubPositions: {
            "1-132": {
              season: feed.season,
              rank: 8,
              points: 15,
              updated: now - 86400000,
            },
          },
        },
        "en-GB",
      );
      await page.locator(".personal-day").waitFor();
      await button(page, /Preview league, Ligue 1/).waitFor();
      await page.locator(".visit-changes button").first().click();
      assert.match(await page.locator(".visit-changes").innerText(), /8th →/);
      assert.doesNotMatch(
        await page.locator(".feature-time").innerText(),
        /AM|PM/,
      );
      await layout(page, design + theme);
      assert.equal(
        await page.evaluate(() => document.getAnimations().length),
        0,
      );
      await page.close();
    }
  }
  await checkRecovery({ browser, base, errors, visit, button, stored });
  await checkPlanner({ browser, base, errors });
  assert.deepEqual(errors, []);
  console.log(
    "First visits, matchday, primary club, Undo and saved preferences passed",
  );
} finally {
  await browser.close();
  await server.close();
}
