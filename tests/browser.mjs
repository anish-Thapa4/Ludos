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
  await p.evaluate(() => document.fonts.ready);
  assert.match(
    await p.locator("body").evaluate((el) => getComputedStyle(el).fontFamily),
    /Instrument Sans/,
  );
  assert.match(
    await p
      .locator("h2")
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily),
    /Bricolage Grotesque/,
  );
  await shot("home");
  const guide = p.locator(".league-guide > button");
  async function checkGuide(expected) {
    await guide.waitFor();
    assert.equal(await guide.getAttribute("aria-expanded"), String(expected));
  }
  await checkGuide(false);
  await p.setViewportSize({ width: 1440, height: 900 });
  await checkGuide(true);
  await p.setViewportSize({ width: 390, height: 844 });
  await checkGuide(false);
  for (const expected of [true, false]) {
    await guide.click();
    await p.reload({ waitUntil: "domcontentloaded" });
    await checkGuide(expected);
  }
  await p.locator(".select").first().click();
  await shot("sheet");
  await p.keyboard.press("Escape");
  for (const name of ["Cups", "Stats", "Learn", "Leagues"]) {
    await p.getByRole("button", { name, exact: true }).first().click();
    await shot(name);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await shot("desktop");
  await p.locator(".row > button").first().click();
  await shot("desktopExpanded");
  assert(await p.locator(".expanded").evaluate((el) => el.offsetHeight < 215));
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator("nav").getByText("Stats", { exact: true }).click();
  await p.getByRole("button",{name:"Filter by league"}).click();
  await p.getByRole("dialog").getByText("Bundesliga").click();
  await p.locator(".shade").waitFor({state:"detached"});
  await p.getByPlaceholder("Find a club").fill("Bayern");
  await p.locator(".rank-club").first().click();
  assert.equal(await p.locator(".honours h1").innerText(), "Bayern Munich");
  await p.getByPlaceholder("Find a club").fill("");
  await p.getByRole("button",{name:"Filter by league"}).click();
  await p.getByRole("dialog").getByText("All leagues").click();
  await p.emulateMedia({ colorScheme: "dark" });
  for (const width of [1680, 1024, 800, 320]) {
    await p.setViewportSize({ width, height: width === 1680 ? 980 : 800 });
    await shot("stats" + width);
    assert(
      await p
        .locator(".club-browser")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.waitForTimeout(500);
  await p.locator(".rank-list").evaluate((el) => (el.scrollTop = 450));
  const offset = await p.locator(".rank-list").evaluate((el) => el.scrollTop);
  await p.locator(".rank-club").nth(11).click();
  assert.equal(
    await p.locator(".rank-list").evaluate((el) => el.scrollTop),
    offset,
  );
  await p.locator("nav").getByText("Leagues", { exact: true }).click();
  const navSize = () =>
    p.locator("nav").evaluate((el) => [el.offsetWidth, el.offsetHeight]);
  const size = await navSize();
  for (const name of ["Stats", "My Clubs", "Leagues"]) {
    await p.getByRole("button", { name, exact: true }).first().click();
    await p.waitForTimeout(480);
    assert.deepEqual(await navSize(), size);
    assert.equal(
      await p
        .locator(".page-content")
        .evaluate((el) => getComputedStyle(el).animationName),
      "desktop-page-in",
    );
  }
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
  await click("Leagues");
  await p.locator(".select").first().click();
  await p.locator(".choice").first().click();
  const league = await p.locator(".select").first().innerText();
  await p.evaluate(() => scrollTo(0, 160));
  await p.locator("nav.mini").waitFor();
  assert.match(await p.locator("nav.mini").innerText(), /PL/);
  await p.evaluate(() => scrollTo(0, 0));
  await click("Fixtures");
  await click("Cups");
  await p.locator(".select").first().click();
  await p.locator(".choice").first().click();
  await click("All rounds");
  await p.locator(".select").last().click();
  await p.locator(".choice").first().click();
  const cupViews = await p.locator(".select").allInnerTexts();
  await click("Stats");
  await click("A–Z");
  await p.locator(".rank-club").nth(3).click();
  const club = await p.locator(".card h1").first().innerText();
  await p.waitForFunction(() => scrollY === 0);
  await p.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await p.locator(".card h1").first().innerText(), club);
  await p.locator("button.on").filter({ hasText: "A–Z" }).waitFor();
  await click("Cups");
  await p.locator(".select").nth(1).waitFor();
  assert.deepEqual(await p.locator(".select").allInnerTexts(), cupViews);
  await click("Bracket");
  await click("Leagues");
  assert.equal(await p.locator(".select").first().innerText(), league);
  await p.locator("button.on").filter({ hasText: "Fixtures" }).waitFor();
  await click("About Ludos");
  await p.locator(".about h1").waitFor();
  await shot("about");
  await click("My Clubs");
  await p.getByText("Who do you support?").waitFor();
  await shot("empty");
  await click("Track a club");
  await click("Bayern Munich");
  await click("Arsenal");
  await p.keyboard.press("Escape");
  await click("Settings");
  await p.getByLabel("Display name").fill("Alex");
  await p.getByRole("dialog").getByText("My Clubs", { exact: true }).click();
  await click("10");
  await click("Fonts");
  await p.getByRole("group", { name: "Headings", exact: true }).getByRole("button", { name: "Source Serif 4" }).click();
  await p.getByRole("group", { name: "Body", exact: true }).getByRole("button", { name: "DM Sans" }).click();
  await shot("fonts");
  await click("Design");
  await p.getByRole("button", { name: "blue", exact: true }).click();
  assert.equal(await p.locator("html").evaluate(el => el.style.getPropertyValue("--accent")), "#3b82f6");
  for (const design of ["Terrace", "Gazette"]) {
    await click(design);
    for (const mode of ["Dark", "Light"]) {
      await click(mode);
      const surface = await p
        .locator(".sheet header")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.notEqual(surface, "rgba(0, 0, 0, 0)");
      await shot(design + mode);
    }
  }
  await click("Frosted");
  await shot("settings");
  await p.keyboard.press("Escape");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByText("Alex’s clubs").waitFor();
  assert.equal(await p.locator(".favorite").count(), 2);
  assert.match(
    await p.locator("body").evaluate((el) => getComputedStyle(el).fontFamily),
    /DM Sans/,
  );
  assert.match(
    await p
      .locator(".favorites h1")
      .evaluate((el) => getComputedStyle(el).fontFamily),
    /Source Serif/,
  );
  await shot("personal");
  await p.locator(".favorite").first().getByText("Champions League").click();
  await p
    .locator(".select")
    .getByText("Champions League", { exact: true })
    .waitFor();
  await p.waitForTimeout(950);
  assert(
    await p
      .locator("#standing-132")
      .evaluate(
        (el) =>
          el.getBoundingClientRect().top < innerHeight &&
          el.getBoundingClientRect().bottom <=
            el.parentElement.getBoundingClientRect().bottom + 1,
      ),
  );
  await p.evaluate(() => scrollTo(0, 0));
  await click("My Clubs");
  await click("Remove Bayern Munich");
  await click("Remove Arsenal");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByText("Who do you support?").waitFor();
  await click("Leagues");
  await p.locator(".select").click();
  await p.locator(".choice").filter({ hasText: "Bundesliga" }).click();
  const table = p.locator(".standings-scroll");
  async function checkRows(count) {
    await table.waitFor();
    await p.waitForFunction((n) => {
      const list = document.querySelector(".standings-scroll");
      const last = list.children[n - 1];
      return (
        Math.abs(
          last.offsetTop -
            list.firstElementChild.offsetTop +
            last.offsetHeight -
            list.clientHeight,
        ) < 2
      );
    }, count);
  }
  await checkRows(10);
  assert.equal(await table.locator(".row").count(), 18);
  await table.evaluate((list) => (list.scrollTop = list.scrollHeight));
  await shot("scrolled-list");
  assert(
    await table.evaluate(
      (list) =>
        list.lastElementChild.getBoundingClientRect().bottom <=
        list.getBoundingClientRect().bottom + 1,
    ),
  );
  await p.getByPlaceholder("Find a team").fill("no such club");
  await p.getByText("No matching teams.").waitFor();
  await p.getByPlaceholder("Find a team").fill("");
  await checkRows(10);
  for (const size of [5, 15, 0, 10]) {
    await click("Settings");
    await click(size ? String(size) : "All");
    await p.keyboard.press("Escape");
    if (size) await checkRows(size);
    else assert.equal(await table.count(), 0);
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator("#standing-132 > button").click();
  await click("Add to My Clubs");
  await p.locator("#standing-132.tracked").waitFor();
  await click("Remove from My Clubs");
  await p.locator("#standing-132:not(.tracked)").waitFor();
  await shot("bayern");
  await p.locator("#standing-132 > button").click();
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator(".row").first().click();
  // An outgoing row may still be folding when the next one opens.
  await p.locator("#standing-132 .expanded").waitFor({ state: "detached" });
  await p.locator(".expanded").waitFor();
  await p.waitForFunction(
    () =>
      document.querySelector(".expanded").getBoundingClientRect().bottom <=
      innerHeight,
  );
  assert.equal(await p.locator(".expanded dt").count(), 6);
  await shot("expanded");
  const teamName = await p
    .locator(".row .team > div")
    .first()
    .evaluate((el) => el.firstChild.textContent);
  await click("Trophy stats");
  assert.equal(await p.locator(".card h1").first().innerText(), teamName);
  await click("Leagues");
  await click("Results");
  await shot("results");
  await click("Fixtures");
  await p.locator(".match").first().waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await click("Cups");
  await p.locator(".select").click();
  await p.locator(".choice").first().click();
  await click("All rounds");
  await shot("all");
  await click("Settings");
  await p.getByRole("switch").first().click();
  await click("Design");
  await click("Brutalism");
  await click("Dark");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.keyboard.press("Escape");
  await click("Leagues");
  await click("Table");
  await p.setViewportSize({ width: 320, height: 720 });
  await shot("dark");
  await p.evaluate(() => scrollTo(0, 720));
  await p.locator("nav.mini").waitFor();
  await click("Top");
  await p.waitForFunction(() => scrollY === 0);
  await checkMotion(p, click);
  assert.deepEqual(errors, []);
  console.log(
    "Static subpath, navigation, persistence, themes and motion checks passed",
  );
} finally {
  await server.close();
  await browser.close();
}

// Check the production build with both motion preferences and interrupted transitions.
async function checkMotion(page, click) {
  const row = page.locator(".row > button").first();
  const dialog = page.getByRole("dialog");
  const waitForExit = () =>
    page.locator(".shade").waitFor({ state: "detached" });
  await page.evaluate(() => {
    document.addEventListener("animationstart", (event) => {
      window.motionLog.push(event.animationName);
    });
    window.motionLog = [];
  });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => {
      window.motionLog = [];
    });
    await row.click();
    await page.waitForFunction(() => window.motionLog.includes("fill-record"));
    await row.evaluate((button) => button.click());
    await row.evaluate((button) => button.click());
    await page.locator(".disclosure:not([inert]) .expanded").waitFor();
    await row.click();
    await page.locator(".expanded").waitFor({ state: "detached" });
    await click("Settings");
    await dialog.evaluate((sheet) =>
      Promise.all(sheet.getAnimations().map((animation) => animation.finished)),
    );
    await page.keyboard.press("Escape");
    await waitForExit();
    const log = await page.evaluate(() => window.motionLog);
    for (const name of [
      "unfold",
      "fold",
      "dismiss",
      width < 800 ? "sheet-out" : "dialog-out",
    ])
      assert(log.includes(name), name);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await click("Settings");
    await dialog.waitFor();
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.keyboard.press("Escape");
    await waitForExit();
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click("Settings");
  await page.getByRole("switch", { name: /Reduce motion/ }).click();
  await page.keyboard.press("Escape");
  await waitForExit();
  await click("Stats");
  await page.locator(".honours").waitFor();
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
}
