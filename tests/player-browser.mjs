import { createServer } from "vite";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import data from "../public/players/eng.1.json" with { type: "json" };
const players = data.players
  .filter((p) => p.goalsRank)
  .toSorted((a, b) => a.goalsRank - b.goalsRank);
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https:/, (r) => r.abort());
  await page.route("**/api/update/**", (r) => r.abort());
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const find = (s) => page.locator(s).first();
  async function scan(label) {
    // Moving rows can put a player tooltip under the previous click.
    await page.mouse.move(0, 0);
    await page.locator(".forma-tooltip").first().waitFor({ state: "hidden" });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => !!window.axe)))
      await page.addScriptTag({ path: axe });
    const violations = await page.evaluate(async () =>
      (
        await window.axe.run(document, { resultTypes: ["violations"] })
      ).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].html]),
    );
    assert.deepEqual(violations, [], label + " " + JSON.stringify(violations));
    assert(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("dialog[open]")].every(
            (d) => d.scrollWidth <= d.clientWidth,
          ),
      ),
    );
  }
  await page.goto(base + "stats/#players");
  await find(".leader-columns article").waitFor();
  await scan("board");
  await find(".leader-columns .table-link").click();
  await find(".club-shares .share-member").waitFor();
  await scan("profile");
  await find(".player-profile .circle").click();
  await button("Compare players").click();
  await find(".player-choice .choice").waitFor();
  await scan("similar");
  await find(".player-choice input").fill(players[1].name);
  await find(".player-choice .choice").click();
  await find(".player-pair").waitFor();
  await scan("compare");
  const comparison = new URL(page.url());
  assert.equal(comparison.searchParams.get("against"), players[1].id);
  assert.equal(comparison.searchParams.get("player"), players[0].id);
  await page.goBack();
  await find("dialog").waitFor({ state: "detached" });
  await button("My Players").click();
  await find(".roster .table-link").waitFor();
  await button("All Players").click();
  await button("Guess the player").click();
  await scan("quiz");
  for (let i = 0; i < 5; i++) {
    await find(".player-quiz .grid button").click();
    if (i < 4) await button("Next").click();
  }
  await button("Play again").waitFor();
  await scan("review");
  await find(".player-quiz .choice").click();
  await find(".player-profile").waitFor();
  await page.goto(
    base +
      "stats/?player=" +
      players[0].id +
      "&against=" +
      players[1].id +
      "&in=eng.1",
  );
  await find(".player-pair").waitFor();
  await scan("link");
  assert((await find(".player-pair").innerText()).includes(players[1].name));
  await find(".player-profile .player-club a").click();
  await find(".honours").waitFor();
  await find(".honours a[href*='squad=']").click();
  await find(".club-shares .share-member").waitFor();
  await scan("club");
  await button("All clubs").click();
  await find(".player-mode button").click();
  await page.getByRole("option", { name: "G+A per game", exact: true }).click();
  await find(".involvement").waitFor();
  await find(".player-minimum button").click();
  await page.getByRole("option", { name: "Apps ≥ 5", exact: true }).click();
  await page
    .getByRole("option", { name: "Apps ≥ 5", exact: true })
    .waitFor({ state: "hidden" });
  await scan("combined");
  assert(Number(await find(".leader-columns dd").textContent()) >= 5);
  await page.keyboard.press("Control+k");
  await find("dialog .search input").fill(players[0].name);
  await find("dialog a[href*='?player=']").click();
  await find(".player-profile").waitFor();
  assert.equal(new URL(page.url()).searchParams.get("player"), players[0].id);
  await page.reload();
  await find(".player-profile").waitFor();
  await page.route("**/players/eng.1.json", (route) =>
    route.fulfill({ json: { players: [null] } }),
  );
  await page.goto(base + "stats/#players");
  await button("Retry").waitFor();
  await page.unroute("**/players/eng.1.json");
  await button("Retry").click();
  await find(".leader-columns .table-link").waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
