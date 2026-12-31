import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import feed from "../../snapshots/eng.1.json" with { type: "json" };
import { dismissDialog } from "./assertions.mjs";

// Set a small deterministic schedule. Real snapshots can have no remaining
// fixtures in June, or no simultaneous kickoffs during the winter break.
export async function checkPlanner({ browser, base, errors }) {
  const p = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    timezoneId: "UTC",
  });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route(/^https:/, (r) => r.abort());
  const day = feed.year + "-10-17";
  const previous = feed.year + "-10-16";
  await p.clock.setFixedTime(new Date(day + "T10:00:00Z"));
  const games = feed.games.slice(0, 3).map((g, i) => ({
    ...g,
    state: i ? "scheduled" : "final",
    done: !i,
    timeTBD: false,
    status: "",
    endDate: null,
    date: (i ? day : previous) + "T15:00Z",
    teams: g.teams.map((t, j) => ({ ...t, score: String(j) })),
  }));
  await p.addInitScript(
    (state) => {
      if (!localStorage.ludos) localStorage.ludos = JSON.stringify(state);
      Object.defineProperty(navigator, "share", {
        value: async ({ url }) => {
          window.shared = url;
        },
      });
    },
    {
      preferences: { autoRefresh: false },
      trackedClubs: [games[1].teams[0].id],
      snapshot0: { ...feed, games },
    },
  );
  const button = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" });
  const path = "planner/?day=" + day + "&competition=eng.1";
  await p.goto(base + path, { waitUntil: "domcontentloaded" });
  await p.locator(".plan-row").first().waitFor();
  assert.equal(await p.locator(".plan-row").count(), 2);
  await button("Share matchday").click();
  assert.equal(await p.evaluate(() => window.shared), base + path);
  const selected = p.locator(".plan-dates [aria-pressed=true]");
  await selected.press("ArrowUp");
  await p.waitForURL(/day=\d+-10-10/);
  assert.equal(
    await p.locator(".plan-dates [aria-pressed=true]:focus").count(),
    1,
  );
  await p.keyboard.press("ArrowDown");
  await p.waitForURL(base + path);
  await button("Previous matchday").click();
  await p.waitForURL(base + path.replace(day, previous));
  await button("Hide scores").click();
  assert.equal(await p.locator(".plan-side b").count(), 0);
  await button(/^Reveal score/).click();
  assert.equal(await p.locator(".plan-side b").count(), 2);
  await button("Next matchday").click();
  const stars = p.locator(".plan-tools .circle");
  await stars.nth(0).click();
  await stars.nth(1).click();
  await button("Starred").click();
  await p.locator(".plan-export").waitFor();
  assert.equal(await p.locator(".plan-conflict").count(), 2);
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    button(/Download .ics/).click(),
  ]);
  const content = await readFile(await file.path(), "utf8");
  assert.equal(content.match(/BEGIN:VEVENT/g).length, 2);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator(".plan-export").waitFor();
  await button(/^Unstar/)
    .first()
    .click();
  assert.equal(await p.locator(".plan-conflict").count(), 0);

  await p.locator("main nav").getByRole("button", { name: "My Clubs" }).click();
  await button("Season predictions").click();
  await button("My picks").click();
  await p.setViewportSize({ width: 1200, height: 820 });
  await p.locator("dialog").getByText("No picks yet").waitFor();
  await dismissDialog(p);
  await button("Search clubs").click();
  await p.locator("dialog input").fill(games[1].teams[0].name);
  await p.locator("dialog .choice").first().click();
  await p
    .locator("#standing-" + games[1].teams[0].id + "[data-highlighted]")
    .waitFor();
  await p.close();
}
