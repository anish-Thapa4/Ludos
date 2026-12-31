import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import feed from "../snapshots/eng.1.json" with { type: "json" };

const server = await preview({
  base: "/Ludos/",
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const [i, language] of ["en", "de", "fr", "es", "pt", "en"].entries()) {
    const p = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width: 360, height: 780 },
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route(/^https:/, (r) => r.abort());
    await p.route("https://gc.zgo.at/count.js", (r) =>
      r.fulfill({ contentType: "application/javascript", body: "" }),
    );
    await p.clock.setFixedTime(new Date(feed.updated));
    await p.addInitScript(
      (seed) => {
        localStorage.ludos = JSON.stringify(seed);
      },
      {
        theme: (i + 1) % 3,
        trackedClubs: i === 5 ? [] : i === 0 ? ["359"] : ["359", "132", "83"],
        preferences: {
          language,
          accent: ["purple", "blue", "green", "mono"][i % 4],
          autoRefresh: false,
          still: i !== 0,
        },
      },
    );
    await p.goto(server.resolvedUrls.local[0], {
      waitUntil: "domcontentloaded",
    });
    await p.locator("html[lang=" + language + "] .headline-result").waitFor();
    await p.locator(i === 5 ? ".start-clubs" : ".personal-day").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.locator(".week-tracker + .welcome-links").waitFor();
    const island = p.locator(".home-headlines");
    assert.equal(await island.locator("button").count(), 1);
    assert.equal(await island.locator(".score-controls").count(), 0);
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 840 });
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [
              ...document.querySelectorAll(
                ".home-tools,.headline-result,.feature,.week-grid,.week-tracker,.other-clubs",
              ),
            ].every((el) => el.scrollWidth <= el.clientWidth + 1),
        ),
        language + " " + width,
      );
      if (i > 0 && i < 5) {
        const list = p.locator(".club-scroll");
        assert.equal(
          (await p.locator(".other-clubs").boundingBox()).height,
          width > 850
            ? (await p.locator(".league-demo").boundingBox()).height
            : 410,
        );
        await list.focus();
        await list.press("End");
        await list.locator(".club-summary a").last().focus();
        assert(
          await list.evaluate(
            (el) =>
              document.activeElement.getBoundingClientRect().bottom <=
              el.getBoundingClientRect().bottom + 1,
          ),
        );
        await p.evaluate(() => scrollTo(0, 0));
      }
      if (process.env.LUDOS_HOME_SHOTS && [360, 1440].includes(width))
        await p.screenshot({
          path: "test-results/island-" + i + "-" + width + ".png",
        });
    }
    await p.setViewportSize({ width: 320, height: 720 });
    const style = await p.addStyleTag({
      content: "html{font-size:125%!important}",
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      language + " enlarged text",
    );
    await style.evaluate((el) => el.remove());
    await island.locator(".headline-item").press("Enter");
    await p.locator(".game-details").waitFor();
    await p.goBack();
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
