import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright";
import { competitionPath } from "../src/data/routes.mjs";
import world from "../src/pages/international/world-2026.json" with { type: "json" };
import mls from "../snapshots/usa.1.json" with { type: "json" };

const server = await preview({
  base: "/Ludos/",
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    timezoneId: "UTC",
    serviceWorkers: "block",
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:/, (r) => r.abort());
  const first = world.games[0];
  await page.addInitScript((code) => {
    localStorage.ludos = JSON.stringify({
      trackedNations: [code],
      preferences: { language: "en", autoRefresh: false },
    });
  }, first.home);
  async function visit(path, selector) {
    await page.goto(server.resolvedUrls.local[0] + path, {
      waitUntil: "domcontentloaded",
    });
    await page.locator(selector).first().waitFor();
    console.log(path);
  }
  await visit("international/?edition=world-2026", ".national-group");
  assert.equal(await page.locator(".national-group").count(), 12);
  await visit("international/?edition=world-2026&stage=Knockout", ".bracket");
  assert.equal(await page.locator(".bracket .ties").count(), 5);
  await visit("international/?edition=qual-afc", ".national-group");
  await visit("my-clubs/?view=nations", ".nation-saved");
  await visit(
    "planner/?competition=world-2026&view=mine&day=" + first.date.slice(0, 10),
    ".plan-fixture",
  );
  await page.locator(".plan-fixture").first().click();
  await page.getByRole("button", { name: "Lineups", exact: true }).click();
  await page.locator(".lineup-pitch").first().waitFor();
  await visit(competitionPath(20, mls.year), ".group-label");
  assert.equal(await page.locator(".group-label").count(), 2);
  for (const id of [20, 21, 22, 23])
    await visit(competitionPath(id, mls.year, true), ".bracket .ties");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
