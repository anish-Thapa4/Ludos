// One browser session exercises Vite and the built site in sequence.
import { checkResponsive } from "./browser/responsive.mjs";
import { checkPreferences } from "./browser/preferences.mjs";
import { checkStandings } from "./browser/standings.mjs";
import assert from "node:assert/strict";
import bundesliga from "../snapshots/ger.1.json" with { type: "json" };
import { createServer } from "vite";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const server = await createServer({
  server: { host: "localhost", port: 0, open: false },
});
try {
  await server.listen();
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Keep the fixture window aligned with the season in the test data.
  await p.clock.setFixedTime(new Date(bundesliga.updated));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });
  async function shot(name) {
    await p.waitForTimeout(450);
    console.log(
      name,
      await p.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
        document.querySelectorAll("img").length,
        [...document.images].filter((x) => !x.naturalWidth).length,
      ]),
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await p.screenshot({ path: "/tmp/test" + name + ".png" });
  }
  async function click(label) {
    if (
      [
        "Leagues",
        "My Clubs",
        "Cups",
        "Stats",
        "Settings",
        "Ludos About",
      ].includes(label) &&
      (await p.locator("nav.mini").isVisible())
    ) {
      await p.locator("nav.mini button").click();
    }
    await p.getByRole("button", { name: label, exact: true }).first().click();
  }

  await checkResponsive(p, shot);
  await checkPreferences(p, click, shot);
  await checkStandings(p, click, shot);
  assert.deepEqual(errors, []);
  console.log(
    "Static subpath, navigation, persistence, themes and motion checks passed",
  );
} finally {
  await server.close();
  await browser.close();
}
