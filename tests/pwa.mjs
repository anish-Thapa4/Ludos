import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";
import { competitionPath } from "../src/data/routes.mjs";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const manifest = JSON.parse(fs.readFileSync("dist/manifest.webmanifest"));
assert.equal(manifest.name, "Ludos");
assert.equal(manifest.short_name, "Ludos");
assert.equal(manifest.scope, "./");
assert.equal(manifest.start_url, "./");
assert.equal(manifest.display, "standalone");
assert(manifest.icons.some((i) => i.purpose === "maskable"));
for (const icon of manifest.icons) {
  const file = fs.readFileSync("dist/" + icon.src);
  assert.equal(file.readUInt32BE(16) + "x" + file.readUInt32BE(20), icon.sizes);
}

let revision = 1;
const server = await preview({
  base: "/Ludos/",
  preview: { host: "127.0.0.1", port: 0 },
  plugins: [
    {
      name: "simulate-worker-release",
      configurePreviewServer(server) {
        server.middlewares.use("/Ludos/alerts.js", (_, res) => {
          res.setHeader("Content-Type", "application/javascript");
          res.end(
            fs
              .readFileSync("dist/alerts.js", "utf8")
              .replace('"version":"', '"version":"' + revision + "-"),
          );
        });
      },
    },
  ],
});
const base = server.resolvedUrls.local[0];
assert(base.endsWith("/Ludos/"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => console.error(error.message));
  await page.route(/^https:/, (r) => r.abort());
  await page.clock.setFixedTime(new Date(feed.updated));
  await page.addInitScript(() => {
    if (!localStorage.ludos)
      localStorage.ludos = JSON.stringify({
        preferences: { autoRefresh: false },
        trackedClubs: ["359"],
        theme: 2,
      });
  });
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await page.screenshot({
      path:
        (process.env.LUDOS_REPORTS || "test-results") + "/pwa-" + name + ".png",
    });
  };
  await page.goto(base);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  // Chrome resolves a supplied manifest id from the origin. Defaulting to
  // start_url keeps distinct project sites on the same host independent.
  const session = await page.context().newCDPSession(page);
  await session.send("Page.enable");
  const app = await session.send("Page.getAppId");
  assert.equal(app.appId, base);
  const info = await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistrations()).map((r) => [
      r.scope,
      r.active.scriptURL,
    ]),
  );
  assert.deepEqual(info, [[base, base + "alerts.js"]]);
  await page.evaluate(() =>
    window.dispatchEvent(
      Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt: async () => {},
        userChoice: Promise.resolve({ outcome: "accepted" }),
      }),
    ),
  );
  const install = page.getByRole("button", { name: "Install", exact: true });
  await install.waitFor();
  await shot("install");
  await install.click();
  await page.waitForFunction(() => JSON.parse(localStorage.ludos).pwaInstalled);
  await page.goto(base + competitionPath(0, feed.year));
  await page.locator(".row").first().waitFor();
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".row").first().waitFor();
  await page.locator(".sync-line time").first().waitFor();
  await shot("league-offline");
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.locator(".personal-day").waitFor();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".personal-day").waitFor();
  await page.locator(".sync-line time").first().waitFor({ state: "attached" });
  await shot("home-offline");
  await page.context().setOffline(false);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.ludos);
    state.reminders = {
      test: { title: "Test match", at: Date.now() + 600000 },
    };
    localStorage.ludos = JSON.stringify(state);
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("Test match kicks off in 10 min").waitFor();
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.ludos).reminders),
    {},
  );
  await page.locator(".alert-notice").click();
  revision++;
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  const refresh = page
    .locator(".club-toast")
    .getByRole("button", { name: "Refresh" });
  await refresh.waitFor();
  await shot("update");
  await Promise.all([page.waitForEvent("domcontentloaded"), refresh.click()]);
  await page.locator(".personal-day").waitFor();
  const keys = await page.evaluate(async () => await caches.keys());
  assert.equal(keys.length, 1);
  assert(keys[0].includes(":2-"));
  assert.deepEqual(
    await page.evaluate(async () =>
      (await (await caches.open((await caches.keys())[0])).keys())
        .filter((r) => !r.url.startsWith(document.baseURI))
        .map((r) => r.url),
    ),
    [],
  );
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.ludos).trackedClubs),
    ["359"],
  );
  console.log(
    "One scoped worker, installation UI, offline Home and league, explicit update and old-cache cleanup passed",
  );
} finally {
  await browser.close();
  await server.close();
}
