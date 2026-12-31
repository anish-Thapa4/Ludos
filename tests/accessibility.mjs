// The regular suite checks accessibility. Visual mode reuses the same
// routes and browser state against any previously built dist directory.
import { dismissDialog } from "./browser/assertions.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { preview } from "vite";
import { chromium } from "playwright";
import { competitionPath } from "../src/data/routes.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const visual = process.argv[2] === "--visual";
const server = await preview({
  ...(visual
    ? { configFile: false, build: { outDir: process.argv[3] || "dist" } }
    : {}),
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
// No accepted moderate findings. Keep the complete findings for review,
// including rules outside the critical/serious deployment gate.
const report = [];
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const layouts = [
  [360, "Classic", 1],
  [1440, "Classic", 2],
  [360, "Classic", 2],
  [1440, "Classic", 1],
];
const button = (p, name) => p.getByRole("button", { name, exact: true });
const results = process.env.LUDOS_REPORTS || "test-results";
fs.mkdirSync(results, { recursive: true });
async function audit(width, design, theme) {
  const page = await browser.newPage({
    viewport: { width, height: 860 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    colorScheme: theme === 2 ? "dark" : "light",
  });
  // Keep the audit on local fixtures. Exercise real image markup without
  // waiting on the crest CDN, and retain fallback badges for visual comparisons.
  await page.route(/^https:/, (route) => {
    if (!visual && route.request().resourceType() === "image")
      return route.fulfill({
        path: "public/football.svg",
        contentType: "image/svg+xml",
      });
    return route.abort();
  });
  page.setDefaultTimeout(12000);
  await page.clock.setFixedTime(new Date(feed.updated));
  await page.addInitScript(
    ({ design, theme }) => {
      localStorage.ludos = JSON.stringify({
        preferences: { design, autoRefresh: false },
        theme,
        ...(location.search
          ? {}
          : { trackedClubs: ["359"], primaryClub: "359", onboarded: true }),
      });
    },
    { design, theme },
  );
  async function visit(path, selector) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await page.locator(selector).first().waitFor();
    if (!visual) await page.addScriptTag({ path: axe });
    await page.evaluate(() => document.fonts.ready);
  }
  async function scan(view) {
    const label = [view, design, theme, width].join("-");
    if (visual) return captureLayout(page, results + "/" + label);

    const violations = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        resultTypes: ["violations"],
      });
      return result.violations.map(({ id, impact, help, helpUrl, nodes }) => ({
        id,
        impact,
        help,
        helpUrl,
        nodes: nodes.map(({ target, failureSummary }) => ({
          target,
          failureSummary,
        })),
      }));
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    report.push({ label, overflow, violations });
    console.log(
      label,
      overflow,
      violations.map((x) => x.id + "=" + x.nodes.length).join(" "),
    );
    fs.writeFileSync(results + "/axe.json", JSON.stringify(report, null, 2));
    if (
      [
        "home",
        "planner",
        "tracked",
        "league",
        "bracket",
        "stats",
        "settings",
        "feed",
        "coverage",
        "sources",
      ].includes(view)
    )
      await page.screenshot({ path: results + "/" + label + ".png" });
  }
  await visit("?fresh", ".start-clubs");
  if (!visual) {
    assert.equal(
      await page
        .locator("body")
        .evaluate((el) => getComputedStyle(el).backgroundImage),
      "none",
      design,
    );
    assert.equal(
      await page
        .locator(".card")
        .first()
        .evaluate((el) => getComputedStyle(el).backdropFilter),
      "none",
      design,
    );
  }
  await scan("home");
  await visit("", ".personal-day .feature, .personal-day .club-summary");
  await scan("tracked");
  await visit("planner/", ".plan-fixture");
  await scan("planner");
  await visit(competitionPath(0, feed.year), ".standings-card .row");
  await scan("league");
  await visit(competitionPath(5, feed.year - 1, true), ".bracket,.round-games");
  await scan("bracket");
  await visit("stats/", ".honours .club-matches");
  await scan("stats");
  await visit("learn/", ".page-content h1");
  await scan("learn");
  await visit("my-clubs/", ".favorite");
  await scan("my-clubs");
  await button(page, "Track a club").press("Enter");
  await page.locator("dialog .choice").first().waitFor();
  await scan("picker");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  await button(page, "Settings").press("Enter");
  await page.locator("dialog .preferences").waitFor();
  await scan("settings");
  const search = page.getByPlaceholder("Search settings");
  await search.fill("kickoff");
  await page.getByRole("button", { name: /^Kickoff reminders,/ }).waitFor();
  await search.fill("zzzzz");
  await page.getByText("No matching settings").waitFor();
  await search.fill("");
  await dismissDialog(page);
  await visit("sources/", ".reading h1");
  await scan("sources");
  await visit("feed/", ".reading h1");
  await scan("feed");
  await visit("about/", ".about dd");
  assert.equal(
    await page.locator(".about dd [aria-hidden]").first().innerText(),
    "5",
  );
  await scan("coverage");
  if (visual) {
    await visit("stats/#players", ".leader-columns article");
    await scan("players");
    await visit("about/", ".about");
    await scan("about");
  }
  await page.close();
}
// Geometry and computed styles distinguish layout changes from small
// antialiasing differences between runs. Ignore offscreen lazy images.
async function captureLayout(page, path) {
  await page.evaluate(() => document.fonts.ready);
  // Wait for failed crest requests and lazy style chunks to settle.
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path + ".png", animations: "disabled" });
  const elements = await page.evaluate(() => {
    const rows = [];
    for (const element of document.querySelectorAll(
      "#root *,dialog,dialog *",
    )) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (!width || !height || y >= innerHeight || y + height <= 0) continue;
      const style = getComputedStyle(element);
      rows.push([
        element.tagName,
        x,
        y,
        width,
        height,
        style.fontFamily,
        style.fontSize,
        style.fontWeight,
        style.color,
        style.backgroundColor,
        style.borderRadius,
      ]);
    }
    return rows;
  });
  fs.writeFileSync(path + ".json", JSON.stringify(elements));
}
try {
  for (const layout of layouts) await audit(...layout);
  assert(!report.some((x) => x.overflow > 0), "Horizontal overflow");
  assert(
    !report.some((x) =>
      x.violations.some((v) => ["serious", "critical"].includes(v.impact)),
    ),
    "See axe.json",
  );
} finally {
  await browser.close();
  await server.close();
}
