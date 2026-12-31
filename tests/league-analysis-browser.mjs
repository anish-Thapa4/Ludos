import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { preview } from "vite";
import { chromium } from "playwright";
import { competitionPath } from "../src/data/routes.mjs";
import { seasonLabel } from "../src/data/competitions.mjs";
import {
  leagueResults,
  leagueRankings,
} from "../src/utils/season/leagueInsights.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const errors = [];
const { results } = leagueResults(feed);
const rows = leagueRankings(feed.table, results);

async function exercise() {
  const page = await browser.newPage({
    viewport: { width: 320, height: 750 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (err) => errors.push(err));
  await page.route(/^https:/, (route) =>
    route.request().resourceType() === "image"
      ? route.fulfill({
          path: "public/football.svg",
          contentType: "image/svg+xml",
        })
      : route.abort(),
  );
  await page.route("**/api/summary/**", (route) => route.fulfill({ json: {} }));
  await page.clock.setFixedTime(new Date(feed.updated));
  await page.addInitScript((id) => {
    localStorage.ludos = JSON.stringify({
      preferences: { autoRefresh: false },
      trackedClubs: [id],
    });
  }, rows[0].team.id);
  await page.goto(base + competitionPath(0, feed.year));
  await page.addScriptTag({ path: axe });
  const panel = page.locator(".league-insights");
  const button = (name) =>
    panel.getByRole("button", { name, exact: typeof name === "string" });
  const open = () =>
    page.getByRole("button", { name: "League insights", exact: true }).click();
  async function choose(key, name) {
    await button(new RegExp("^" + key + ",")).click();
    await page.getByRole("option").filter({ hasText: name }).first().click();
  }
  async function check(view) {
    const failures = await page.evaluate(async () => {
      const axe = await window.axe.run(document, {
        resultTypes: ["violations"],
      });
      return axe.violations
        .filter((v) => ["serious", "critical"].includes(v.impact))
        .map((v) => v.id + " " + v.nodes[0].target);
    });
    assert.deepEqual(failures, [], view);
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 768 ? 390 : 800 });
      assert(
        await page
          .locator("dialog")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        view + " " + width,
      );
    }
  }
  await open();
  await choose("Opponents", "Top half");
  const opponents = new Set(
    rows.slice(0, feed.table.length / 2).map((r) => r.team.id),
  );
  const ranked = leagueRankings(feed.table, results, { opponents, limit: 5 });
  const download = page.waitForEvent("download");
  await button("Download CSV").click();
  const csv = fs.readFileSync(await (await download).path(), "utf8");
  assert.equal(csv.trim().split("\r\n").length, ranked.length + 1);
  assert(csv.includes('"Top half"'));
  assert(csv.split("\r\n")[1].includes(ranked[0].team.name));
  await choose("Opponents", rows[0].team.name);
  await panel.locator("button.insight-line").first().click();
  assert(
    (
      await panel.locator(".insight-results > button").first().innerText()
    ).includes(rows[0].team.name),
  );
  await check("Table");

  await button("Records").click();
  for (const label of [
    "Longest clean sheet run",
    "Longest unbeaten run",
    "Biggest win",
    "Biggest defeat",
    "Form change · highest first",
    "Form change · lowest first",
  ]) {
    await choose("Records", label);
    await panel.locator("button.record-line").first().waitFor();
  }
  await panel.locator("button.record-line").first().click();
  assert.equal(await panel.locator(".insight-results > button").count(), 10);
  await check("Records");
  await button("Race").click();
  await choose("Target", "Top 4");
  await panel.locator(".league-race tbody button").last().click();
  assert((await panel.locator(".league-race h3").innerText()).length);
  await check("Race");
  await panel
    .locator(".insight-links")
    .getByRole("button", { name: "Trends" })
    .click();
  await choose("Club", rows[0].team.name);
  await choose("Trends", "Position");
  await panel.getByRole("slider").press("Home");
  assert.equal(await panel.getByRole("slider").inputValue(), "1");
  await choose("Trends", "Goal difference");
  assert.equal(await panel.locator("polyline").count(), 2);
  const archive = "**/archive/" + (feed.year - 1) + "/eng.1.json";
  await page.route(archive, (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await choose("Compare", seasonLabel(feed.year - 1));
  await button("Retry").click();
  await panel
    .locator(".insight-card table thead th:nth-child(3)")
    .last()
    .waitFor();
  await check("Trends");
  await panel.locator(".insight-game button[aria-haspopup]").first().click();
  await page.locator(".game-details").waitFor();
  await page.goBack();
  await page.locator("dialog").waitFor({ state: "detached" });
  await open();
  await panel.locator("button.insight-line").first().click();
  await button("Show profile").click();
  await page.locator(".honours").waitFor();
  await page.goto(base + competitionPath(0, feed.year - 1));
  await open();
  await panel.locator("button.insight-line").first().click();
  await panel.locator(".insight-results > button").first().click();
  await page.locator(".game-details").waitFor();
  await page.waitForURL(/match=eng.1(%3A|:)past-/);
  const title = await page.locator("dialog h2").first().innerText();
  await page.reload();
  await page.locator(".game-details").waitFor();
  assert.equal(await page.locator("dialog h2").first().innerText(), title);
  await page.goBack();
  await page.locator("dialog").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  if (
    rows.length === feed.table.length &&
    rows.some((r) => r.matches.length >= 10)
  )
    await exercise();
} finally {
  await browser.close();
  await server.close();
}
