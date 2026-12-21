import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { preview } from "vite";
import { chromium } from "playwright";
import { competitionPath } from "../src/data/routes.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
// No accepted moderate findings. Keep the complete findings for review,
// including rules outside the critical/serious deployment gate.
const report = [];
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const layouts = [
  [360, "Classic", 1],
  [1440, "Classic", 2],
  [360, "Frosted", 2],
  [1440, "Frosted", 1],
  [360, "Terrace", 1],
  [1440, "Terrace", 2],
];
const button = (p, name) => p.getByRole("button", { name, exact: true });
const results = process.env.LUDOS_REPORTS || "test-results";
fs.mkdirSync(results, { recursive: true });
async function audit(width, design, theme) {
  const page = await browser.newPage({
    viewport: { width, height: 860 },
    reducedMotion: "reduce",
    colorScheme: theme === 2 ? "dark" : "light",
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
    await page.addScriptTag({ path: axe });
    await page.evaluate(() => document.fonts.ready);
  }
  async function scan(view) {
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
    const label = [view, design, theme, width].join("-");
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
    if (["home", "tracked", "league", "bracket", "stats"].includes(view))
      await page.screenshot({ path: results + "/" + label + ".png" });
  }
  await visit("?fresh", ".start-clubs");
  await scan("home");
  await visit("", ".personal-day .feature, .personal-day .club-summary");
  await scan("tracked");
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
  await page.close();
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
