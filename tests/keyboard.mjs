import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer } from "vite";
import { chromium } from "playwright";
import feed from "../snapshots/eng.1.json" with { type: "json" };
const results = process.env.LUDOS_REPORTS || "test-results";
fs.mkdirSync(results, { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 820 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  await p.clock.setFixedTime(new Date(feed.updated));
  await p.addInitScript(
    () =>
      (localStorage.ludos = JSON.stringify({
        preferences: { autoRefresh: false },
      })),
  );
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });
  const key = (k) => p.keyboard.press(k);
  const button = (name) => p.getByRole("button", { name, exact: true });
  async function tabTo(locator) {
    await locator.waitFor();
    for (let i = 0; i < 80; i++) {
      if (await locator.evaluate((el) => el === document.activeElement)) return;
      await key("Tab");
    }
    throw Error("Not reachable by Tab: " + locator);
  }
  async function capture(name) {
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => getComputedStyle(document.activeElement).outlineStyle !== "none",
      ),
      name + " focus",
    );
    await p.screenshot({ path: results + "/focus-" + name + ".png" });
  }
  async function escape(trigger) {
    assert(
      await p.evaluate(() => !!document.activeElement.closest("dialog[open]")),
    );
    for (const k of ["Shift+Tab", "Tab", "Tab"]) {
      await key(k);
      assert(
        await p.evaluate(
          () => !!document.activeElement.closest("dialog[open]"),
        ),
      );
    }
    await key("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    assert(
      await trigger.evaluate((el) => el === document.activeElement),
      "Return to " + trigger,
    );
  }
  await tabTo(button("My Clubs"));
  await capture("navigation");
  await key("Enter");
  await tabTo(button("Track a club"));
  await key("Enter");
  await p.locator("dialog input").waitFor();
  await tabTo(p.locator("dialog input"));
  await p.keyboard.type("Arsenal");
  await key("ArrowDown");
  await capture("picker");
  await key("Enter");
  await p.locator(".club-toast").waitFor();
  assert(
    await p.evaluate(() => !document.activeElement.closest(".club-toast")),
  );
  await p.locator(".favorite").first().waitFor();
  await escape(button("Track a club"));
  await tabTo(button("Leagues"));
  await key("Enter");
  const row = p.locator(".standing-toggle").first();
  await tabTo(row);
  await capture("standings");
  await key("Enter");
  await p.locator(".expanded").waitFor();
  assert.equal(await row.getAttribute("aria-expanded"), "true");
  await key("Enter");
  await tabTo(button("Cups"));
  await key("Enter");
  await tabTo(button("All rounds"));
  await key("Enter");
  const round = p.getByRole("button", { name: /^Choose a round/ });
  await tabTo(round);
  await key("Enter");
  await p.getByRole("option").first().waitFor();
  await key("ArrowDown");
  await key("Enter");
  await p.getByRole("option").first().waitFor({ state: "detached" });
  await tabTo(button("Settings"));
  await key("Enter");
  await p.locator("dialog .preferences").waitFor();
  await tabTo(
    p.getByRole("dialog").getByRole("button", { name: /^Start page,/ }),
  );
  await capture("settings");
  await escape(button("Settings"));
  // A 720 CSS pixel layout at 200% has a 360 CSS pixel viewport.
  await p.setViewportSize({ width: 360, height: 450 });
  for (const label of ["Home", "Leagues", "Stats", "Cups", "My Clubs"]) {
    if (label === "Stats") {
      await button("Home").press("Enter");
      await p.locator('.welcome-links a[href="./stats/"]').press("Enter");
    } else await button(label).press("Enter");
    await p.locator(".page-content > :not(.skeleton-layout)").first().waitFor();
    assert(
      await p.evaluate(
        () => innerWidth === document.documentElement.scrollWidth,
      ),
      label,
    );
  }
  console.log(
    "Keyboard navigation, selection, dialog focus, return, standings, rounds and reflow passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
