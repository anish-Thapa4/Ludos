import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { competitionPath } from "../src/data/routes.mjs";
import {
  countdown,
  kickoff,
  nextGame,
  nextMatchday,
  scheduleFor,
} from "../src/utils/matchday.mjs";
import feed from "../snapshots/ger.1.json" with { type: "json" };

const now = feed.updated;
const game = feed.games.find((g) => Date.parse(g.date) > now);
const postponed = { ...game, status: "Postponed", timeTBD: true };
assert.equal(kickoff(postponed, false), "Postponed");
assert.equal(countdown(postponed, now), "");
assert.equal(kickoff({ ...game, timeTBD: true }, true), "TBD");
assert.equal(nextGame([postponed, game], now), game);
assert.equal(
  scheduleFor(
    [{ games: [game, game] }],
    game.teams.map((t) => t.id),
  ).length,
  1,
);
assert.deepEqual(nextMatchday([], now), []);
assert.deepEqual(nextMatchday([game], now), [game]);

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
const errors = [];
async function visit(path = "", state, locale = "en-US") {
  const page = await browser.newPage({
    viewport: { width: 360, height: 760 },
    reducedMotion: "reduce",
    locale,
  });
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date(now));
  page.on("pageerror", (e) => errors.push(e.message));
  if (state)
    await page.addInitScript((data) => {
      if (!localStorage.ludos) localStorage.ludos = JSON.stringify(data);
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
  assert(
    await p
      .locator("nav.forma-nav button")
      .evaluateAll(
        (buttons) =>
          buttons.length === 5 &&
          buttons.every((b) => b.scrollWidth <= b.clientWidth + 1),
      ),
    name + " nav",
  );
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
  await p.setViewportSize({ width: 360, height: 760 });
  await p.getByPlaceholder("Find your club").fill("Bayern München");
  await button(p, "Bayern Munich").press("Enter");
  await p.getByText("Bayern Munich added to My Clubs").waitFor();
  await button(p, /^Preview league, Bundesliga/).waitFor();
  assert.equal(await p.locator(".nav-count").innerText(), "1");
  await button(p, /See my matchday/).click();
  await p.locator(".personal-day").waitFor();
  await layout(p, "personal");
  assert.match(await p.locator(".feature").innerText(), /Bayern Munich/);
  assert.match(await p.locator(".feature-time").innerText(), /AM|PM/);
  assert(
    await p
      .locator(".last-score")
      .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
  );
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
  await button(dialog, "Arsenal").click();
  await dialog.getByText("Arsenal added to My Clubs").waitFor();
  await button(dialog, "View").click();
  await button(p, "Make Arsenal primary").click();
  await button(p, "Remove Arsenal").click();
  await button(p, "Undo").click();
  assert.equal((await stored(p)).primaryClub, "359");
  await layout(p, "clubs");
  await button(p, "Arsenal Premier League details").click();
  await p.locator(".favorite .record-bar").waitFor();
  await layout(p, "detail");
  await button(p, "Recent results").click();
  await p.locator(".favorite .recent-games").waitFor();
  await button(p, "Arsenal Premier League details").click();
  await button(p, "Show schedule for Arsenal").click();
  await button(p, /Filter Up next by club, Arsenal/).waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await button(p, "Home").click();
  await button(p, /Preview league, Premier League/).waitFor();
  assert.match(await p.locator(".feature").innerText(), /Arsenal/);
  await p.setViewportSize({ width: 1280, height: 900 });
  await layout(p, "personal-wide");
  await button(p, "Learn").click();
  await p.locator(".learn-hero").waitFor();
  await layout(p, "learn");
  await p.setViewportSize({ width: 360, height: 760 });
  await layout(p, "learn-mobile");
  await button(p, "Stats").click();
  await p.locator(".stats-tools").waitFor();
  await layout(p, "stats");
  await p.getByPlaceholder("Find a club").fill("Arsenal");
  for (const [label, amount] of [
    ["Domestic cups", 14],
    ["Europa League", 0],
    ["Champions League", 0],
  ]) {
    await button(p, /^Rank by,/).click();
    await p.getByRole("option", { name: label, exact: true }).click();
    assert.equal(await p.locator(".rank-club b").innerText(), String(amount));
  }
  await button(p, "Filters").click();
  await button(p, /Minimum trophy wins/).click();
  await p.getByRole("option", { name: "1+ wins", exact: true }).click();
  await p.getByText("No matching clubs.").waitFor();
  await button(p, "Reset search").click();
  await p.getByPlaceholder("Find a club").fill("ucl Bayern");
  await layout(p, "filtered");
  await p.getByPlaceholder("Find a club").press("Enter");
  await p
    .locator(".profile-heading h1")
    .filter({ hasText: "Bayern Munich" })
    .waitFor();
  await p.close();

  const skip = await visit();
  await button(skip, "Just exploring").click();
  await skip.reload({ waitUntil: "domcontentloaded" });
  await skip.locator(".overview").waitFor();
  assert.equal(await skip.locator(".start-clubs").count(), 0);
  await button(skip, "Standings").click();
  await button(skip, "Follow Arsenal").click();
  await button(skip, "View").click();
  await skip.locator(".favorite").waitFor();
  await skip.getByRole("link", { name: "About Ludos", exact: true }).click();
  await skip.locator(".about-hero").waitFor();
  assert.equal(
    await skip.locator(".brand-home img").getAttribute("src"),
    "./football.svg",
  );
  await skip.close();

  const deep = await visit(competitionPath(2, feed.year));
  await deep.locator(".row").first().waitFor();
  assert.equal(await deep.locator(".start-clubs").count(), 0);
  // Keep the archive pending until the loading indicator is visible.
  let release;
  const loading = new Promise((resolve) => {
    release = resolve;
  });
  await deep.route("**/archive/**", async (route) => {
    await loading;
    await route.continue();
  });
  await button(deep, /^Season,/).click();
  await deep.getByRole("option").nth(1).click();
  try {
    await deep.locator(".skeleton-line").first().waitFor();
  } finally {
    release();
  }
  await deep.locator(".row").first().waitFor();
  await deep.close();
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
      assert.match(await page.locator(".movement").innerText(), /8th →/);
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
  assert.deepEqual(errors, []);
  console.log(
    "First visits, matchday, primary club, Undo and saved preferences passed",
  );
} finally {
  await browser.close();
  await server.close();
}
