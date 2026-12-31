import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { preview } from "vite";
import news from "../src/pages/home/news.json" with { type: "json" };
import feed from "../snapshots/eng.1.json" with { type: "json" };

import { parseBackup } from "../src/utils/backup.mjs";

const server = await preview({
  base: "/Ludos/",
  preview: { host: "127.0.0.1", port: 0 },
});
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
try {
  const context = await browser.newContext({
    serviceWorkers: "block",
    timezoneId: "UTC",
    reducedMotion: "reduce",
    viewport: { width: 320, height: 760 },
  });
  const errors = [];
  context.on("page", (page) =>
    page.on("pageerror", (e) => errors.push(e.message)),
  );
  await context.route(/^https:/, (r) =>
    r.request().resourceType() === "image"
      ? r.fulfill({ path: "public/football.svg", contentType: "image/svg+xml" })
      : r.abort(),
  );
  const p = await context.newPage();
  p.setDefaultTimeout(9000);
  const next = feed.games.find((g) => !g.done && !g.timeTBD && !g.status);
  const now = next ? Date.parse(next.date) - 86400000 : feed.updated;
  await p.clock.setFixedTime(new Date(now));
  await p.addInitScript(
    (seed) => {
      if (!localStorage.ludos) localStorage.ludos = JSON.stringify(seed);
    },
    {
      trackedClubs: ["359"],
      preferences: { autoRefresh: false, still: true },
      onboarded: true,
      reminders: { example: { title: "Upcoming fixture", at: now + 86400000 } },
    },
  );
  const visit = async (path) =>
    p.goto(base + path, { waitUntil: "domcontentloaded" });
  const button = (name, scope = p) =>
    scope.getByRole("button", { name, exact: typeof name === "string" });
  const state = () => p.evaluate(() => JSON.parse(localStorage.ludos));
  async function audit(selector, label) {
    await p.locator(selector).first().waitFor();
    if (!(await p.evaluate(() => !!window.axe)))
      await p.addScriptTag({ path: axe });
    await p.evaluate(() => document.fonts.ready);
    const issues = await p.evaluate(
      async (selector) =>
        (
          await window.axe.run(document.querySelector(selector), {
            resultTypes: ["violations"],
          })
        ).violations.map((v) => [
          v.id,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]),
      selector,
    );
    assert.deepEqual(issues, [], label);
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: width === 768 ? 390 : 760 });
      assert(
        await p.evaluate(
          (sel) =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll(sel)].every(
              (el) => el.scrollWidth <= el.clientWidth + 1,
            ),
          selector,
        ),
        label + " " + width,
      );
    }
    await p.setViewportSize({ width: 320, height: 760 });
    if (process.env.LUDOS_PERSONAL_SHOTS)
      await p
        .locator(selector)
        .first()
        .screenshot({ path: "test-results/personal-" + label + ".png" });
  }
  await visit("");
  await button("Edit Home").press("Enter");
  await p.locator(".week-tracker + .welcome-links").waitFor();
  const showWeek = p.getByRole("checkbox", { name: "Seven days" });
  await showWeek.uncheck();
  await p.locator(".week-grid").waitFor({ state: "detached" });
  await showWeek.check();
  await button("Move up · Seven days").click();
  await button("Move up · Seven days").click();
  await audit(".dashboard-widget", "editor");
  await button("Past week").click();
  await audit(".week-grid", "week");
  await button("Next week").click();
  assert.deepEqual((await state()).dashboard, ["week", "day", "links"]);
  assert.equal(await button("My library").count(), 0);
  const options = p.locator(".week-sources");
  await button(/Favourite competitions/, options).click();
  await p.getByRole("option", { name: "Premier League", exact: true }).click();
  await options.getByText("Premier League", { exact: true }).waitFor();
  await p.locator(".week-matches .day-row").first().waitFor();
  await audit(".week-tracker", "tracker");
  await p.locator(".week-grid button").last().click();
  assert.equal(
    await p.locator(".week-grid button").last().getAttribute("aria-pressed"),
    "true",
  );
  await button("Edit Home").click();
  await button("Edit Home").click();
  await button(/Cancel reminder/).click();
  assert.deepEqual((await state()).reminders, {});
  const second = await context.newPage();
  second.setDefaultTimeout(9000);
  await second.goto(base, { waitUntil: "domcontentloaded" });

  await second
    .locator(".week-source:has(button) a")
    .filter({ hasText: "Premier League" })
    .waitFor();
  await button("Settings").click();
  await button("Design").click();
  await p.getByRole("switch", { name: "High contrast" }).click();
  await second.locator('html[data-contrast="true"]').waitFor();
  await audit(".preferences", "contrast");
  await button("Data").click();
  await button("Deselect all").click();
  assert(await button("Download backup").isDisabled());
  await button("Select all").click();
  const cached = p
    .locator(".device-data")
    .getByRole("button", { name: /Cached schedules/ });
  if (await cached.count()) await cached.click();
  await audit(".device-data", "storage");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    button("Download backup").click(),
  ]);
  const path = await file.path();
  assert.deepEqual(
    parseBackup(readFileSync(path, "utf8")).groups.following
      .favouriteCompetitions,
    ["eng.1"],
  );
  await button("Clear selected").click();
  await button("Cancel").click();
  await button("Clear selected").click();
  await button("Confirm removal").click();
  await second
    .locator(".week-source:has(button) a")
    .filter({ hasText: "Premier League" })
    .waitFor({ state: "detached" });
  const input = p.locator(".device-data input[type=file]");
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await p.getByText(/Choose a valid Ludos/).waitFor();
  await input.setInputFiles(path);
  await button("Restore selected").click();
  await second
    .locator(".week-source:has(button) a")
    .filter({ hasText: "Premier League" })
    .waitFor();
  await second.close();
  await p.goBack();
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator(".week-grid").waitFor();
  const story = news["eng.1"][0];
  await p.clock.setFixedTime(new Date(story.published));
  await visit("feed/?competition=eng.1");
  await p.locator(".news-card").first().waitFor();
  await button(/Category,/).click();
  await p.getByRole("option", { name: story.category, exact: true }).click();
  await button(/^Mark all as read/).click();
  await button(/^Undo/).click();
  assert.equal((await state()).feedLibrary.read.length, 0);
  await button("Save story").first().click();
  await button("Mark as read").first().click();
  await button("History").click();
  assert.equal(await p.locator(".news-card").count(), 1);
  await audit(".news-feed", "history");
  await button("Saved").click();
  await button("New collection").click();
  await p.getByLabel("Collection name").fill("Weekend");
  await button("Save").click();
  await p
    .locator(".feed-search")
    .getByRole("button", { name: /Collection,/ })
    .click();
  await p.getByRole("option", { name: /Weekend/ }).click();
  await audit(".news-feed", "collection");
  await visit("feed/?club=359");
  await p.getByRole("heading", { name: "Arsenal", exact: true }).waitFor();
  await p.clock.setFixedTime(new Date(now));
  const previous = feed.games.find((g) => g.done);
  const planner = async (game) =>
    visit("planner/?competition=eng.1&day=" + game.date.slice(0, 10));
  if (previous) {
    await planner(previous);
    await button("Matchday briefing").click();
    await audit(".day-brief", "recap");
    await button("Hide scores").click();
    assert.equal(await p.locator(".day-brief .plan-story").count(), 0);
    await button("Hide scores").click();
  }
  if (next) {
    await planner(next);
    await button(/Competition,/)
      .first()
      .click();
    await p.getByRole("option", { name: "Favourite competitions" }).click();
    await button(/^Match status,/).click();
    await p.getByRole("option", { name: "Upcoming", exact: true }).click();
    await button("Matchday briefing").click();
    await p.locator(".plan-choices .picker-trigger").first().click();
    await p.getByRole("option").nth(1).click();
    await button(/Break between matches,/).click();
    await p.getByRole("option", { name: /15 min/ }).click();
    await audit(".day-brief", "itinerary");
    const [cal] = await Promise.all([
      p.waitForEvent("download"),
      button(/Download .ics/).click(),
    ]);
    assert.match(readFileSync(await cal.path(), "utf8"), /BEGIN:VEVENT/);
    await p.locator(".day-brief .plan-story").first().click();
    await button("Star", p.locator("dialog")).click();
    await p.goBack();
    await p.locator(".plan-tools .circle[aria-pressed=true]").first().waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
