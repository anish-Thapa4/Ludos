// Keep service workers out of network interception tests. The installed worker has its own PWA suite.
import assert from "node:assert/strict";
import { competitionPath } from "../../src/data/routes.mjs";
import feed from "../../snapshots/ger.1.json" with { type: "json" };

const now = feed.updated;

export async function checkRecovery({
  browser,
  base,
  errors,
  visit,
  button,
  stored,
}) {
  const deep = await visit(
    competitionPath(2, feed.year),
    undefined,
    "en-US",
    "block",
  );
  await deep.locator(".row").first().waitFor();
  assert.equal(await deep.locator(".start-clubs").count(), 0);
  // Keep the archive pending until the loading indicator is visible.
  let release;
  const loading = new Promise((resolve) => {
    release = resolve;
  });
  await deep.route("**/archive/**", async (route) => {
    await loading;
    await route.continue();
  });
  await button(deep, /^Season,/).click();
  await deep.getByRole("option").nth(1).click();
  try {
    await deep.locator(".forma-skeleton").first().waitFor();
  } finally {
    release();
  }
  await deep.locator(".row").first().waitFor();
  await deep.close();
  // A new directory and a missing schedule must not hide an older score.
  const offline = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width: 360, height: 760 },
  });
  offline.setDefaultTimeout(10000);
  offline.on("pageerror", (e) => errors.push(e.message));
  await offline.clock.setFixedTime(new Date(now));
  await offline.addInitScript(
    (old) => {
      if (!localStorage.ludos)
        localStorage.ludos = JSON.stringify({
          preferences: { autoRefresh: false },
          snapshot1: old,
        });
    },
    {
      ...feed,
      updated: now - 60000,
      table: feed.table.map((team, i) =>
        i ? team : { ...team, name: "Saved team" },
      ),
    },
  );
  const schedule = "**/current/ger.1-*.json";
  await offline.route(schedule, (route) => route.abort());
  await offline.goto(base + competitionPath(1, feed.year), {
    waitUntil: "domcontentloaded",
  });
  await button(offline, "Retry").waitFor();
  await offline
    .locator(".row")
    .filter({ hasText: "Saved team" })
    .first()
    .waitFor();
  await offline.unroute(schedule);
  await button(offline, "Retry").click();
  await offline
    .locator(".row")
    .filter({ hasText: feed.table[0].name })
    .first()
    .waitFor();
  await offline.route("**/current/*.json", (route) => route.abort());
  await offline.reload({ waitUntil: "domcontentloaded" });
  await offline
    .locator(".row")
    .filter({ hasText: feed.table[0].name })
    .first()
    .waitFor();
  assert.equal(await button(offline, "Retry").count(), 0);
  await offline.close();
  for (const damaged of [
    "{",
    {
      trackedClubs: {},
      preferences: { name: 42 },
      reminders: { bad: null },
      snapshot0: { games: [null] },
      "view.league": [],
    },
  ]) {
    const recovered = await visit("", damaged);
    await recovered.locator(".start-clubs").waitFor();
    await button(recovered, "Settings").click();
    await recovered.getByRole("dialog").waitFor();
    const state = await stored(recovered);
    assert.equal(state.schemaVersion, 1);
    assert.deepEqual(state.trackedClubs, []);
    assert.equal(Object.hasOwn(state.preferences, "name"), false);
    await recovered.close();
  }
}
