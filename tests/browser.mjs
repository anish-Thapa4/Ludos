import assert from "node:assert/strict";
import path from "node:path";
import { createServer } from "vite";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await server.listen();
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });
  await p.waitForSelector(".row", { timeout: 8000 });
  async function shot(name) {
    await p.waitForTimeout(700);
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
  await shot("home");
  await p.locator(".select").first().click();
  await shot("sheet");
  await p.keyboard.press("Escape");
  for (const name of ["Cups", "Stats", "Learn", "Leagues"]) {
    await p.locator("nav").getByText(name, { exact: true }).click();
    await shot(name);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await shot("desktop");
  await p.setViewportSize({ width: 390, height: 844 });
  const base = "https://example.test/ludos/";
  await p.route(base + "**", (route) => {
    const file =
      new URL(route.request().url()).pathname.slice(7) || "index.html";
    return route.fulfill({ path: path.resolve("dist", file) });
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  const click = (label) =>
    p.getByRole("button", { name: label, exact: true }).first().click();
  await click("Track a club");
  await click("Arsenal");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator(".club").getByText("Arsenal", { exact: true }).waitFor();
  await p.locator(".row").first().click();
  await p.locator(".expanded").waitFor();
  await click("Results");
  await shot("results");
  await click("Fixtures");
  await p.locator(".match").first().waitFor();
  await click("Cups");
  await p.locator(".select").click();
  await p.locator(".choice").first().click();
  await click("All rounds");
  await shot("all");
  await click("Settings");
  await click("Dark");
  await click("View source code");
  await p.locator("pre").waitFor();
  await p.keyboard.press("Escape");
  await click("Leagues");
  await click("Table");
  await p.setViewportSize({ width: 320, height: 720 });
  await shot("dark");
  await p.evaluate(() => scrollTo(0, 720));
  await p.locator("nav.mini").waitFor();
  await click("Top");
  await p.waitForFunction(() => scrollY === 0);
  assert.deepEqual(errors, []);
  console.log(
    "Static subpath, navigation, persistence and theme checks passed",
  );
} finally {
  await server.close();
  await browser.close();
}
