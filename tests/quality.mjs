import { competitionPath } from "../src/data/routes.mjs";
import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import feed from "../snapshots/eng.1.json" with { type: "json" };
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 760 },
    colorScheme: "dark",
    hasTouch: true,
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const match = feed.games.find(
    (g) => !g.done && g.teams.some((t) => t.id === "359"),
  );
  await p.clock.setFixedTime(new Date(Date.parse(match.date) + 60000));
  await p.addInitScript(() => {
    localStorage.ludos = JSON.stringify({
      trackedClubs: ["359", "132", "83"],
      preferences: { autoRefresh: false, hour12: true },
    });
  });
  await p.route(/^https:/, (route) => route.abort());
  let available = false;
  await p.route("**/api/update/**", (route) =>
    available && route.request().url().endsWith("eng.1")
      ? route.fulfill({
          json: {
            ...feed,
            updated: Date.now(),
            games: [{ ...match, state: "live", detail: "28'" }],
          },
        })
      : route.fulfill({ status: 503 }),
  );
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });
  const feature = p.locator(".feature");
  await feature.getByText(/Score updating/).waitFor();
  await feature.locator(".crest-fallback").last().waitFor();
  await p.evaluate(() => document.fonts.ready);
  for (const width of [320, 1440, 320]) {
    await p.setViewportSize({ width, height: 760 });
    await p.waitForTimeout(500);
    assert(
      await feature.evaluate((el) => {
        const [a, b] = [...el.querySelectorAll(".crest-fallback")].map((c) =>
          c.getBoundingClientRect(),
        );
        const time = el.querySelector(".feature-time").getBoundingClientRect();
        return (
          a.right <= time.left &&
          b.left >= time.right &&
          document.documentElement.scrollWidth <= innerWidth
        );
      }),
    );
    assert(
      await p.locator(".personal-day").evaluate((card) => {
        const [a, b] = [...card.querySelectorAll(".day-actions a")].map((el) =>
          el.getBoundingClientRect(),
        );
        const box = card.getBoundingClientRect();
        return (
          document
            .querySelector(".status-bar .sync-line")
            .getBoundingClientRect().bottom <= box.top &&
          Math.abs(a.left + b.right - box.left - box.right) < 2
        );
      }),
    );
    await p.locator(".day-following .more-summaries").waitFor();
    if (width === 1440) {
      const coming = await p.locator(".other-clubs").boundingBox();
      const league = await p.locator(".league-demo").boundingBox();
      assert(
        coming.x + coming.width < league.x && Math.abs(coming.y - league.y) < 2,
      );
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.screenshot({ path: "/tmp/quality-columns.png", fullPage: true });
      await p.emulateMedia({ reducedMotion: "no-preference" });
    }
    await p.screenshot({ path: "/tmp/quality-" + width + ".png" });
  }
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  await button("Refresh").click();
  await feature.getByText("Score unavailable").waitFor();
  available = true;
  await feature.getByRole("button", { name: "Retry" }).click();
  await feature.getByText(/LIVE · 28/).waitFor();
  await p.screenshot({ path: "/tmp/quality-live.png" });
  await feature.locator(".feature-teams").click();
  await p
    .locator("dialog")
    .getByRole("button", { name: "Share", exact: true })
    .click();
  const draft = p.locator(".share-editor textarea");
  assert.match(await draft.inputValue(), /28'/);
  await draft.fill("My matchday");
  await button("Cancel").click();
  await p.locator(".game-teams button").last().click();
  const row = p.locator("#standing-" + match.teams[1].id);
  await row.locator(".standing-toggle").waitFor();
  assert.equal(await row.getAttribute("data-highlighted"), "true");
  assert(
    await row
      .locator(".standing-toggle")
      .evaluate((el) => el.offsetHeight >= 44),
  );
  await button("My Clubs").click();
  const crest = p.locator(".next-for-club .crest-fallback").first();
  await crest.waitFor();
  assert.equal((await crest.boundingBox()).width, 22);
  await p.route(/espncdn.*teamlogos/, (route) =>
    route.fulfill({
      path: "public/football.svg",
      contentType: "image/svg+xml",
    }),
  );
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  await p.locator(".next-for-club img.crest-ready").first().waitFor();
  const card = p.locator(".favorite").first();
  const toggle = card.locator(".detail-toggle");
  const position = () =>
    toggle.evaluate((el) => {
      const box = el.getBoundingClientRect(),
        parent = el.closest(".favorite").getBoundingClientRect();
      return {
        top: box.top - parent.top,
        offset: Math.abs(
          box.left + box.width / 2 - parent.left - parent.width / 2,
        ),
        bottom: parent.bottom - box.bottom,
      };
    });
  const closed = await position();
  assert(closed.offset < 1 && closed.bottom < 24);
  await toggle.click();
  await card.locator(".club-breakdown").waitFor();
  await card
    .locator(".disclosure")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const expanded = await position();
  assert(
    expanded.top > closed.top + 44 &&
      expanded.offset < 1 &&
      expanded.bottom < 24,
  );
  await toggle.click();
  await card.locator(".disclosure").waitFor({ state: "detached" });
  assert(Math.abs((await position()).top - closed.top) < 1);
  await button("Settings").click();
  const dialog = p.locator("dialog.preferences-dialog");
  await dialog.waitFor();
  await p.waitForTimeout(450);
  await dialog.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished)),
  );
  const box = await dialog.boundingBox();
  assert(Math.abs(box.y + box.height - 760) < 1);
  assert(!(await dialog.getByLabel("Close").isVisible()));
  const search = dialog.locator(".forma-search");
  assert(
    await search.evaluate((el) => {
      const field = el.getBoundingClientRect(),
        body = el.parentElement
          .querySelector(".settings-body")
          .getBoundingClientRect();
      return (
        Math.abs(body.bottom - field.bottom) < 6 &&
        getComputedStyle(el).backdropFilter.includes("blur")
      );
    }),
  );
  await p.screenshot({ path: "/tmp/quality-settings.png" });
  await button("Restore Defaults").tap();
  await button("Restore defaults").waitFor();
  await button("Cancel").tap();
  assert.equal(
    await p.locator("html").getAttribute("data-effective-mode"),
    "dark",
  );
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.waitForTimeout(350);
  await p.screenshot({ path: "/tmp/quality-settings-wide.png" });
  await p.setViewportSize({ width: 320, height: 760 });
  await p.waitForTimeout(400);
  await p.mouse.click(10, 5);
  await dialog.waitFor({ state: "detached" });
  await button("Settings").click();
  await dialog.waitFor();
  await p.waitForTimeout(450);
  const title = await dialog.locator(".forma-dialog-title").boundingBox();
  await p.mouse.move(100, title.y + 12);
  await p.mouse.down();
  await p.mouse.move(100, title.y + 150, { steps: 8 });
  await p.mouse.up();
  await dialog.waitFor({ state: "detached" });
  // Use real touch input so native scrolling can compete with sheet dragging.
  await button("Settings").tap();
  const body = dialog.locator(".settings-body");
  await body.waitFor();
  await dialog.getByRole("button", { name: "Design", exact: true }).tap();
  await dialog.getByRole("group", { name: "Accent" }).waitFor();
  await dialog.getByRole("button", { name: "General", exact: true }).tap();
  await p.waitForTimeout(450);
  const restingY = (await dialog.boundingBox()).y;
  const client = await p.context().newCDPSession(p);
  const top = (await body.boundingBox()).y + 24;
  const touch = (type, dy = 0) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: 78, y: top + dy }],
    });
  await body.evaluate((el) => (el.scrollTop = 120));
  await touch("touchStart");
  for (let y = 10; y <= 70; y += 10) await touch("touchMove", y);
  assert(await body.evaluate((el) => el.scrollTop > 0 && el.scrollTop < 100));
  assert(Math.abs((await dialog.boundingBox()).y - restingY) < 2);
  for (let y = 80; y <= 190; y += 10) await touch("touchMove", y);
  assert.equal(await body.evaluate((el) => el.scrollTop), 0);
  // Momentum stays native through the end of this gesture.
  assert(Math.abs((await dialog.boundingBox()).y - restingY) < 2);
  await touch("touchEnd");
  await p.waitForTimeout(300);
  assert(Math.abs((await dialog.boundingBox()).y - restingY) < 2);
  await touch("touchStart");
  for (let y = 10; y <= 160; y += 10) await touch("touchMove", y);
  await touch("touchEnd");
  await dialog.waitFor({ state: "detached" });
  await button("Schedule").click();
  await button("Star").click();
  await button("Predict").click();
  const goals = p.locator(".prediction-form input");
  await goals.first().fill("2");
  await goals.last().fill("1");
  await button("Save").click();
  await p.locator("dialog.club-dialog").waitFor({ state: "detached" });
  await button("Season predictions").click();
  await button("My picks").click();
  await button("Share predictions").click();
  assert.match(await draft.inputValue(), /2 – 1/);
  await p.goBack();
  await p.locator("dialog.club-dialog").waitFor({ state: "detached" });
  await button("Home").click();
  await p.locator(".star-opener").first().waitFor();
  await p.locator(".day-actions .club-feed").first().click();
  await p.getByRole("button", { name: /Club, All My Clubs/ }).waitFor();
  for (const [label, href] of [
    ["My Clubs", "./my-clubs/"],
    ["Sources", "./sources/"],
  ]) {
    const link = p.locator("article a.club-feed").filter({ hasText: label });
    assert.equal(await link.getAttribute("href"), href);
    assert.equal(
      await link.evaluate((el) => getComputedStyle(el).textDecorationLine),
      "none",
    );
  }
  await p.goto(server.resolvedUrls.local[0] + competitionPath(0, feed.year), {
    waitUntil: "domcontentloaded",
  });
  await button("Simulate next round").click();
  await p.getByRole("button", { name: /Simulation week/ }).click();
  await p
    .getByRole("option", { name: /Week of/ })
    .nth(1)
    .click();
  await p.locator(".sim-panel fieldset button").first().click();
  assert.equal(
    await p.locator(".sim-panel progress").getAttribute("value"),
    "1",
  );
  assert(
    await p
      .locator(".sim-panel progress")
      .evaluate(
        (el) =>
          parseFloat(getComputedStyle(el).borderRadius) >= el.offsetHeight / 2,
      ),
  );
  const round = p.locator(".sim-week .picker-trigger");
  const pickedWeek = await round.innerText();
  await button("Previous week").click();
  assert.notEqual(await round.innerText(), pickedWeek);
  await button("Next week").click();
  assert.equal(await round.innerText(), pickedWeek);
  assert.equal(
    await p
      .locator(".sim-panel fieldset button")
      .first()
      .getAttribute("aria-pressed"),
    "true",
  );
  await button("Projected table").click();
  await p.locator(".sim-panel tbody tr").first().waitFor();
  await button("Picks").click();
  await p.screenshot({ path: "/tmp/quality-simulator.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
