import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { nextRound } from "../src/utils/season/standings.mjs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { createServer } from "vite";
import feed from "../snapshots/eng.1.json" with { type: "json" };
import { competitionPath } from "../src/data/routes.mjs";
import { fixtureMeta } from "../src/utils/season/predictions.mjs";

const server = await createServer({
  logLevel: "error",
  server: { hmr: false, watch: null, host: "127.0.0.1", port: 0 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const base = server.resolvedUrls.local[0];
const path = base + competitionPath(0, feed.year);
const errors = [];
if (process.env.LUDOS_PICK_SHOTS)
  mkdirSync("test-results", { recursive: true });

try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 760 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    timezoneId: "UTC",
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route(/^https:/, (r) => r.abort());
  await p.route("**/api/**", (r) => r.abort());
  await p.clock.setFixedTime(new Date(feed.year + "-10-20T09:00Z"));
  const games = feed.games.slice(0, 8).map((game, i) => ({
    ...game,
    state: i < 4 ? "final" : "scheduled",
    done: i < 4,
    timeTBD: false,
    status: "",
    date:
      feed.year +
      "-" +
      ["08-01", "08-06", "09-01", "09-28", "10-25", "10-26", "11-01", "12-01"][
        i
      ] +
      "T12:00Z",
    teams: game.teams.map((t, j) => ({ ...t, score: String(j) })),
  }));
  const snapshot0 = { ...feed, games };
  const predictions = games.slice(0, 4).map((game, i) => ({
    ...fixtureMeta({ ...snapshot0, code: "eng.1" }, game),
    pickHome: i === 0 ? 2 : 0,
    pickAway: 1,
    confidence: i === 0 ? 1 : 3,
  }));
  await p.addInitScript(
    (state) => {
      if (!localStorage.ludos) localStorage.ludos = JSON.stringify(state);
    },
    {
      trackedClubs: [games[0].teams[0].id],
      preferences: { autoRefresh: false },
      snapshot0,
      predictions,
    },
  );
  const button = (name, scope = p) =>
    scope.getByRole("button", { name, exact: true });
  async function check(selector, label) {
    const region = p.locator(selector);
    await region.waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert(
      await region.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
      label + " overflow",
    );
    if (process.env.LUDOS_PICK_SHOTS)
      await region.screenshot({
        path: "test-results/season-tools-" + label + ".png",
      });
    if (!(await p.evaluate(() => !!window.axe)))
      await p.addScriptTag({ path: axe });
    const violations = await p.evaluate(
      async (selector) =>
        (
          await window.axe.run(document.querySelector(selector), {
            resultTypes: ["violations"],
          })
        ).violations.map((v) => [v.id, v.impact, v.nodes.map((n) => n.target)]),
      selector,
    );
    assert.deepEqual(violations, [], label);
  }
  const select = async (locator, name) => {
    await locator.locator(".picker-trigger").click();
    await p.getByRole("option", { name, exact: true }).click();
  };
  await p.goto(base + "my-clubs/", { waitUntil: "domcontentloaded" });

  await button("Season predictions").click();
  await button("High").click();
  await p.locator(".prediction-form input").first().fill("3");
  await check(".prediction-hub", "confidence");
  await button("Save").click();
  await button("Reports").click();
  await p.locator(".pick-awards").waitFor();
  await check(".prediction-hub", "achievements");
  await button("Share achievements").click();
  assert.match(
    await p.locator(".share-editor textarea").inputValue(),
    /Exact scores in a row/,
  );
  await button("Cancel").click();
  const panel = p.locator(".pick-reports");
  for (const name of [
    "Month",
    "Clubs",
    "Competition",
    "Confidence",
    "Prediction bias",
    "My league table",
  ]) {
    await select(panel, name);
    if (!name.includes(" ")) {
      await panel.locator(".report-group").first().click();
      await panel.locator(".pick-history").first().waitFor();
    }
    await check(".prediction-hub", name);
  }
  await p.goto(path, { waitUntil: "domcontentloaded" });

  await button("Simulate next round").click();
  const sim = p.locator(".sim-panel");
  await sim.locator("fieldset button").first().click();
  await button("Reset", sim).click();
  await button("Undo", sim).click();
  await button("Season", sim).click();
  await check(".season-scenarios", "season");
  await p.getByLabel("Scenario name").fill("Early lead");
  await button("Save", sim).click();
  const selectors = sim.locator(".scenario-pickers .ludos-picker");
  await select(selectors.last(), "My picks");
  assert.match(
    await sim.locator(".scenario-labels").innerText(),
    /My picks · 1/,
  );
  await check(".season-scenarios", "comparison");
  await select(selectors.first(), "Simulation");
  await button("Fill with estimates").click();
  await sim.getByRole("button", { name: /Apply estimates/ }).waitFor();
  await check(".season-scenarios", "estimates");
  await sim.getByRole("button", { name: /Apply estimates/ }).click();
  assert.match(
    await sim.locator(".scenario-labels").innerText(),
    /Simulation · 4/,
  );
  await p.reload({ waitUntil: "domcontentloaded" });
  await button("Simulate next round").click();
  await button("Season", sim).click();
  await select(selectors.first(), "Saved · Early lead");
  await button("Load scenario").click();
  await button("Load scenario").click();
  await sim.getByLabel("Scenario name").waitFor();
  assert.match(
    await sim.locator(".scenario-labels").innerText(),
    /Simulation · 1/,
  );
  await select(selectors.first(), "Saved · Early lead");
  await button("Remove", sim).click();
  await button("Remove", sim).click();
  await button("Reset all weeks").click();
  await button("Reset", sim).click();
  assert.match(
    await sim.locator(".scenario-labels").innerText(),
    /Simulation · 0/,
  );
  const state = await p.evaluate(() => JSON.parse(localStorage.ludos));
  assert.deepEqual(state["scenarios." + feed.year + ".eng.1"], []);
  assert.equal(state.predictions.at(-1).confidence, 3);
  assert.equal(state.predictions.at(-1).pickHome, 3);
  // Following a shared simulator link must not replace a local week without consent.
  const size = nextRound(games).length;
  const sharedPath = path + "?sim=eng.1:" + "A".repeat(size);
  await p.goto(sharedPath, { waitUntil: "domcontentloaded" });
  await button("Cancel", sim).click();
  assert.equal(await sim.locator("progress").getAttribute("value"), "0");
  await p.goto(sharedPath, { waitUntil: "domcontentloaded" });
  await button("Save", sim).click();
  assert.equal(
    await sim.locator("progress").getAttribute("value"),
    String(size),
  );
  if (process.env.LUDOS_PICK_SHOTS) {
    for (const [index, language] of [
      "en",
      "fr",
      "es",
      "de",
      "pt",
      "en",
    ].entries()) {
      const width = [320, 360, 390, 768, 1024, 1440][index];
      const messages =
        language === "en"
          ? {}
          : JSON.parse(readFileSync("src/locales/" + language + ".json"));
      const tr = (word) => messages[word] ?? word;
      await p.setViewportSize({ width, height: width === 768 ? 480 : 760 });
      await p.evaluate(
        ({ index, language }) => {
          const state = JSON.parse(localStorage.ludos);
          state.preferences.language = language;
          state.preferences.accent = ["purple", "green", "blue", "mono"][
            index % 4
          ];
          state.theme = index % 3;
          localStorage.ludos = JSON.stringify(state);
        },
        { index, language },
      );
      await p.goto(base + "my-clubs/", { waitUntil: "domcontentloaded" });

      await button(tr("Season predictions")).click();
      await button(tr("Reports")).click();
      await p.locator(".pick-awards").waitFor();
      await check(".prediction-hub", "milestones-" + language + width);
      await select(panel, tr("My league table"));
      await check(".prediction-hub", "table-" + language + width);
      await p.goto(path, { waitUntil: "domcontentloaded" });

      await button(tr("Simulate next round")).click();
      await button(tr("Season"), sim).click();
      await check(".sim-panel", "projection-" + language + width);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
