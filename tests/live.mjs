import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import feed from "../snapshots/eng.1.json" with { type: "json" };
import { competitionPath } from "../src/data/routes.mjs";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
const now = Date.UTC(feed.year + 1, 5, 25, 12);
const teams = feed.table
  .slice(0, 2)
  .map(({ name, id, logo }, i) => ({ name, id, logo, score: String(2 - i) }));
const sample = (state, detail, offset = 0) => ({
  teams,
  round: "final",
  date: new Date(now + offset).toISOString(),
  state,
  detail,
  done: state === "final",
  ...(state === "postponed" ? { timeTBD: true, status: "Postponed" } : {}),
});
const snapshot0 = {
  ...feed,
  updated: now - 120000,
  games: [
    sample("live", "67'", -3600000),
    sample("live", "HT", -2700000),
    sample("final", "AET", -600000),
    sample("postponed", undefined, 60000),
    sample("scheduled", undefined, 3600000),
    sample("scheduled", undefined, -60000),
  ],
};
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
    timezoneId: "UTC",
  });
  p.setDefaultTimeout(15000);
  await p.clock.install({ time: new Date(now) });

  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  await p.addInitScript(
    (state) => {
      if (location.search || location.pathname.includes("my-clubs"))
        state.trackedClubs = [state.snapshot0.table[0].id];
      localStorage.ludos = JSON.stringify(state);
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
    },
    {
      onboarded: true,
      snapshot0,
      snapshot5: {
        ...snapshot0,
        table: undefined,
        games: [snapshot0.games[0]],
      },
      preferences: { hour12: false },
    },
  );
  let calls = 0;
  await p.route("**/api/update/**", async (route) => {
    if (!route.request().url().endsWith("eng.1")) return route.abort();
    calls++;
    if (calls === 1) return route.fulfill({ status: 503 });
    await route.fulfill({
      json: {
        ...snapshot0,
        updated: now + 180000,
        games: [sample("live", "70'")],
      },
    });
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator(".overview").waitFor();
  const all = p.locator(".overview .list-toggle").first();
  if (await all.count()) await all.click();
  const overview = p.locator(".overview");
  for (const text of [
    "LIVE · 67'",
    "LIVE · HT",
    "FT · AET",
    "Postponed",
    "13:00",
    "11:59 · Score updating…",
  ])
    assert((await overview.innerText()).includes(text), text);
  // Give lazy crests a chance to finish before capturing the long fixture page.
  await p.evaluate(() => {
    for (const image of document.images) image.loading = "eager";
  });
  await p
    .waitForFunction(
      () => Array.from(document.images).every((img) => img.complete),
      null,
      { timeout: 3500 },
    )
    .catch(() => {});
  for (const width of [360, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({
        path: "/tmp/ludos-states-" + width + "-" + colorScheme + ".png",
        fullPage: true,
      });
    }
  }
  await p.clock.fastForward(60000);
  assert.equal(calls, 0);
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.getByText(/Showing saved scores/).waitFor();
  assert((await overview.innerText()).includes("Score unavailable"));
  assert(
    await overview.getByRole("button", { name: "Retry" }).first().isVisible(),
  );
  await p.clock.fastForward(60000);
  assert.equal(calls, 1);
  await p.clock.fastForward(61000);
  await overview.getByText(/LIVE · 70/).waitFor();
  assert.equal(calls, 2);
  await p.goto(base + competitionPath(0, feed.year), {
    waitUntil: "domcontentloaded",
  });
  await p
    .locator(".match")
    .getByText(/LIVE · 67/)
    .first()
    .waitFor();
  await p.goto(base + competitionPath(5, feed.year, true), {
    waitUntil: "domcontentloaded",
  });
  await p
    .locator(".tie")
    .getByText(/LIVE · 67/)
    .waitFor();
  await p.goto(base + "?tracked", { waitUntil: "domcontentloaded" });
  await p
    .locator(".feature")
    .getByText(/LIVE · 67/)
    .waitFor();
  await p.goto(base + "my-clubs/", { waitUntil: "domcontentloaded" });
  await p
    .locator(".next-for-club")
    .getByText(/LIVE · 67/)
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Simulated live, HT, FT, scheduled, postponed, stale, hidden tab, retry, league, cup and tracked views passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
