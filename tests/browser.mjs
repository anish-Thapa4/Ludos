import assert from "node:assert/strict";
import path from "node:path";
import bundesliga from "../snapshots/ger.1.json" with { type: "json" };
import { createServer } from "vite";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const server = await createServer({
  server: { host: "localhost", port: 0, open: false },
});
try {
  await server.listen();
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Keep the fixture window aligned with the season in the test data.
  await p.clock.setFixedTime(new Date(bundesliga.updated));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });
  // League row and tooltip checks below use the Bundesliga snapshot.
  await p
    .getByRole("button", { name: /^Preview league, Premier League/ })
    .click();
  await p.getByRole("option", { name: "Bundesliga" }).click();
  await p.getByRole("button", { name: "Standings", exact: true }).click();
  await p.locator(".ludos-home .demo-more").click();
  await p.waitForSelector(".row", { timeout: 8000 });
  async function shot(name) {
    await p.waitForTimeout(450);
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
      .locator("h1")
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily),
    /Bricolage Grotesque/,
  );
  await shot("home");
  const footer = p.locator("footer.forma-footer");
  assert.equal(await footer.locator("nav a").count(), 3);
  assert(
    await footer.evaluate(
      (el) =>
        el.getBoundingClientRect().top > innerHeight &&
        getComputedStyle(el.parentElement).position === "static",
    ),
  );
  await footer.getByRole("link", { name: "Preferences" }).click();
  await p.getByRole("dialog", { name: "Settings" }).waitFor();
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.evaluate(() => scrollTo(0, 0));
  async function checkTip(button, label) {
    await button.hover();
    await p.getByRole("tooltip", { name: label, exact: true }).waitFor();
    await p.mouse.move(0, 0);
  }
  await checkTip(
    p.getByRole("button", { name: "Settings", exact: true }),
    "Settings",
  );
  await checkTip(
    p.locator(".row .standing-toggle").first(),
    bundesliga.table[0].name,
  );

  const guide = p.getByRole("button", { name: "League places", exact: true });
  async function checkGuide() {
    await guide.click();
    await p.getByRole("dialog", { name: "League places" }).waitFor();
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.evaluate(() => scrollTo(0, 0));
  }
  const segments = p.locator(".league-tabs");
  const mobileLeague = p.getByRole("button", { name: "Choose a league" });
  await p.setViewportSize({ width: 799, height: 844 });
  await mobileLeague.waitFor();
  assert(!(await segments.isVisible()));
  await p.setViewportSize({ width: 800, height: 844 });
  await segments.locator(".segments").waitFor();
  assert(!(await mobileLeague.isVisible()));
  assert.equal(await segments.locator("button").count(), 6);
  assert(await segments.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await checkTip(segments.getByText("La Liga", { exact: true }), "La Liga");
  await segments.getByText("La Liga", { exact: true }).click();
  assert.equal(
    await segments.locator('[aria-pressed="true"]').innerText(),
    "La Liga",
  );
  await segments.getByText("Bundesliga", { exact: true }).click();
  await p.setViewportSize({ width: 1440, height: 900 });
  await checkGuide();
  await p.setViewportSize({ width: 390, height: 844 });
  await checkGuide();
  await p.locator(".select .picker-trigger").first().click();
  await shot("sheet");
  assert(
    await p
      .getByRole("option")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft) >= 10),
  );
  await p.keyboard.press("End");
  assert.equal(await p.locator('[role="option"]:focus').count(), 1);
  await p.keyboard.press("Escape");
  for (const name of ["Cups", "Stats", "Learn", "Leagues"]) {
    await p.getByRole("button", { name, exact: true }).first().click();
    if (name === "Learn") {
      await p.evaluate(() => scrollTo(0, 0));
      await p.locator("#learn-reference").scrollIntoViewIfNeeded();
      await checkAccordion(p);
      await p.evaluate(() => scrollTo(0, 0));
      await p
        .getByRole("button", { name: "Score → points → table", exact: true })
        .click();
      await p.getByLabel("Add Away goal").click();
      await p.getByText("Draw · 1 point each").waitFor();
      await p.getByRole("button", { name: "All lessons", exact: true }).click();
      await p
        .getByRole("button", { name: "Where each finish leads", exact: true })
        .click();
      await p.getByLabel("League places").click();
      await p.getByRole("option", { name: "Bundesliga" }).click();
      await p.evaluate(() => scrollTo(0, 0));
    }
    await shot(name);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await shot("desktop");
  await p.locator(".row .standing-toggle").first().click();
  await shot("desktopExpanded");
  await checkSchedule(p.locator(".expanded"));
  assert(await p.locator(".expanded").evaluate((el) => el.offsetHeight < 410));
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator("nav.forma-nav").getByText("Stats", { exact: true }).click();
  await p.getByRole("button", { name: "Filters", exact: true }).click();
  await p.getByRole("button", { name: "Filter by league" }).click();
  await p
    .getByRole("option", { name: "Bundesliga" })
    .and(p.locator("button"))
    .click();
  await p.locator(".forma-menu").waitFor({ state: "detached" });
  await p.getByPlaceholder("Find a club").fill("Union Berlin");
  await p.locator(".rank-club").click();
  assert.equal(await p.locator(".honours h1").innerText(), "Union Berlin");
  assert.match(
    await p.locator(".honours a[target=_blank]").getAttribute("href"),
    /Union_Berlin/,
  );
  await checkSchedule(p.locator(".honours"));
  await p.getByPlaceholder("Find a club").fill("Bayern");
  await p.locator(".rank-club").first().click();
  assert.equal(await p.locator(".honours h1").innerText(), "Bayern Munich");
  await p.getByPlaceholder("Find a club").fill("");
  await p.getByRole("button", { name: "Filter by league" }).click();
  await p.getByRole("option", { name: "All leagues" }).click();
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
  await p.evaluate(() => scrollTo(0, 0));
  await p
    .locator("nav.forma-nav")
    .getByText("Leagues", { exact: true })
    .click();
  const navSize = () =>
    p
      .locator("nav.forma-nav")
      .evaluate((el) => [el.offsetWidth, el.offsetHeight]);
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
    return route.fulfill({
      path: path.resolve(
        "dist",
        file.endsWith("/") ? file + "index.html" : file,
      ),
    });
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  async function click(label) {
    if (
      [
        "Leagues",
        "My Clubs",
        "Cups",
        "Stats",
        "Settings",
        "Ludos About",
      ].includes(label) &&
      (await p.locator("nav.mini").isVisible())
    ) {
      await p.locator("nav.mini button").click();
    }
    await p.getByRole("button", { name: label, exact: true }).first().click();
  }
  await click("Leagues");
  await p.locator(".select .picker-trigger").first().click();
  await p.getByRole("option").first().click();
  const league = await p.locator(".select .picker-trigger").first().innerText();
  await p.evaluate(() => scrollTo(0, 160));
  await p.locator("nav.mini").waitFor();
  assert.match(await p.locator("nav.mini").innerText(), /PL/);
  await p.evaluate(() => scrollTo(0, 0));
  await click("Fixtures");
  await click("Cups");
  await p.locator(".select .picker-trigger").first().click();
  await p.getByRole("option").first().click();
  await click("All rounds");
  await p.locator(".select .picker-trigger").last().click();
  await p.getByRole("option").first().click();
  const cupViews = await p.locator(".select .picker-trigger").allInnerTexts();
  await click("Stats");
  await p.locator(".stats-sort").waitFor();
  assert.equal(await p.locator(".stats-sort button").count(), 2);
  await p.getByRole("button", { name: /^Rank by,/ }).click();
  await p
    .getByRole("option", { name: "Champions League", exact: true })
    .and(p.locator("button"))
    .click();
  await p.locator(".rank-club").nth(3).click();
  const club = await p.locator(".card h1").first().innerText();
  await p.waitForFunction(() => scrollY === 0);
  await p.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await p.locator(".card h1").first().innerText(), club);
  await p.getByRole("button", { name: /^Rank by, Champions League/ }).waitFor();
  await click("Cups");
  await p.locator(".select .picker-trigger").nth(1).waitFor();
  assert.deepEqual(
    await p.locator(".select .picker-trigger").allInnerTexts(),
    cupViews,
  );
  await click("Bracket");
  await p.evaluate(() => scrollTo(0, 0));
  await click("Leagues");
  assert.equal(
    await p.locator(".select .picker-trigger").first().innerText(),
    league,
  );
  await p
    .locator('button[aria-pressed="true"]')
    .filter({ hasText: "Fixtures" })
    .waitFor();
  await p.getByRole("link", { name: /Ludos\s*About/ }).click();
  await p.locator(".about h1").waitFor();
  await shot("about");
  await click("My Clubs");
  await p.getByText("Who do you support?").waitFor();
  await shot("empty");
  await click("Track a club");
  for (const name of ["Bayern Munich", "Arsenal"]) {
    await p
      .getByRole("dialog")
      .getByRole("button", { name: new RegExp("^" + name + " ") })
      .click();
  }
  await p.keyboard.press("Escape");
  await click("Settings");
  await p.getByRole("dialog").getByText("My Clubs", { exact: true }).click();
  await p.getByRole("button", { name: /^Standings rows,/ }).click();
  await p.getByRole("option", { name: "10", exact: true }).click();
  await p.getByRole("button", { name: /^Language,/ }).click();
  await p.getByRole("option", { name: "Español" }).click();
  await p.getByRole("dialog", { name: "Ajustes" }).waitFor();
  assert.equal(await p.locator("html").getAttribute("lang"), "es");
  await p.getByRole("button", { name: /^Idioma,/ }).click();
  await p.getByRole("option", { name: "English" }).click();
  await p.getByRole("dialog", { name: "Settings" }).waitFor();
  await click("Fonts");
  await p.getByRole("button", { name: /^Headings,/ }).click();
  await p.getByRole("option", { name: "Source Serif 4" }).click();
  await p.getByRole("button", { name: /^Body,/ }).click();
  await p.getByRole("option", { name: "Bricolage Grotesque" }).click();
  await shot("fonts");
  await click("Design");
  assert.equal(
    await p
      .getByRole("group", { name: "Accent", exact: true })
      .getByRole("button")
      .count(),
    4,
  );
  for (const [accent, ink] of Object.entries({
    purple: "#09090b",
    green: "#09090b",
    mono: "var(--surface)",
    blue: "#ffffff",
  })) {
    await p.getByRole("button", { name: accent, exact: true }).click();
    assert.equal(
      await p
        .locator("html")
        .evaluate((el) => el.style.getPropertyValue("--accent-ink")),
      ink,
    );
  }
  assert.equal(
    await p
      .locator("html")
      .evaluate((el) => el.style.getPropertyValue("--accent")),
    "#2563eb",
  );
  assert.equal(
    await p
      .locator("html")
      .evaluate((el) => el.style.getPropertyValue("--accent-ink")),
    "#ffffff",
  );
  for (const design of ["Terrace", "Classic"]) {
    await click(design);
    for (const mode of ["Dark", "Light"]) {
      await click(mode);
      const surface = await p
        .locator("dialog.preferences-dialog")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.notEqual(surface, "rgba(0, 0, 0, 0)");
      await shot(design + mode);
    }
  }
  await click("Frosted");
  await shot("settings");
  await p.keyboard.press("Escape");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByRole("heading", { name: "My Clubs", exact: true }).waitFor();
  assert.equal(await p.locator(".favorite").count(), 2);
  assert.match(
    await p.locator("body").evaluate((el) => getComputedStyle(el).fontFamily),
    /Bricolage Grotesque/,
  );
  assert.match(
    await p
      .locator(".favorites h1")
      .evaluate((el) => getComputedStyle(el).fontFamily),
    /Source Serif/,
  );
  await click("Past games");
  await p.locator(".match .score").first().waitFor();
  await click("Up next");
  await shot("personal");
  await p
    .locator(".favorite")
    .first()
    .getByText("Champions League", { exact: true })
    .click();
  await p
    .locator(".select .picker-trigger")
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
  await p.locator("nav.forma-nav").waitFor();
  await click("My Clubs");
  await click("Remove Bayern Munich");
  await click("Remove Arsenal");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByText("Who do you support?").waitFor();
  await click("Leagues");
  await p.locator(".select .picker-trigger").click();
  await p.getByRole("option").filter({ hasText: "Bundesliga" }).click();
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
    await p.getByRole("button", { name: /^Standings rows,/ }).click();
    await p
      .getByRole("option", { name: size ? String(size) : "All", exact: true })
      .click();
    await p.keyboard.press("Escape");
    if (size) await checkRows(size);
    else assert.equal(await table.count(), 0);
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator("#standing-132 .standing-toggle").click();
  await click("Add to My Clubs");
  await p.locator("#standing-132.tracked").waitFor();
  await click("Remove from My Clubs");
  await p.locator("#standing-132:not(.tracked)").waitFor();
  await shot("bayern");
  await p.locator("#standing-132 .standing-toggle").click();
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
  await checkSchedule(p.locator(".expanded"));
  await shot("expanded");
  const teamName = await p
    .locator(".row .team > div")
    .first()
    .evaluate((el) => el.firstChild.textContent);
  await click("Trophy stats");
  assert.equal(await p.locator(".card h1").first().innerText(), teamName);
  await click("Leagues");
  await click("Results");
  assert.equal(
    await p.locator(".day-strip button").last().getAttribute("aria-pressed"),
    "true",
  );
  await click("Matches to the left");
  assert.equal(
    await p.locator(".day-strip button").nth(-2).getAttribute("aria-pressed"),
    "true",
  );
  await p.getByLabel("Filter Results by club").click();
  assert(
    await p
      .locator(".forma-menu")
      .evaluate(
        (el) => el.offsetHeight <= 320 && el.scrollHeight > el.clientHeight,
      ),
  );
  await p.getByRole("option", { name: "Bayern Munich" }).click();
  const resultHeight = await p
    .locator(".match-panel")
    .evaluate((el) => el.offsetHeight);
  await p.locator(".match").getByText("Bayern Munich").first().waitFor();
  await shot("results");
  await click("Fixtures");
  await p.locator(".match").first().waitFor();
  assert.equal(
    await p.locator(".day-strip button").first().getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await p.locator(".match-panel").evaluate((el) => el.offsetHeight),
    resultHeight,
  );
  await p.evaluate(() => scrollTo(0, 0));
  await click("Cups");
  await p.locator(".select .picker-trigger").click();
  await p.getByRole("option").first().click();
  await click("All rounds");
  await shot("all");
  await click("Settings");
  await p.getByRole("switch").first().click();
  await click("Design");
  await click("Terrace");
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
  const row = page.locator(".row .standing-toggle").first();
  const dialog = page.getByRole("dialog");
  const waitForExit = () =>
    page.locator("dialog.forma-dialog").waitFor({ state: "detached" });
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
      width < 800 ? "forma-sheet-exit" : "forma-dialog-exit",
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

async function checkSchedule(container) {
  const next = container.locator(".next-games");
  const recent = container.locator(".recent-games");
  for (const section of [next, recent]) {
    const dates = await section
      .locator("time")
      .evaluateAll((nodes) => nodes.map((node) => Date.parse(node.dateTime)));
    assert.equal(dates.length, 5);
    assert(dates.every(Number.isFinite));
    if (section === next) {
      assert(dates.every((date) => date > bundesliga.updated));
      assert.deepEqual(
        dates,
        dates.toSorted((a, b) => a - b),
      );
    } else {
      assert.deepEqual(
        dates,
        dates.toSorted((a, b) => b - a),
      );
    }
    assert(
      await section.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  const a = await next.boundingBox();
  const b = await recent.boundingBox();
  if (!b) {
    await container
      .getByRole("button", { name: "Recent results", exact: true })
      .click();
    assert(await recent.isVisible());
    assert(!(await next.isVisible()));
    await container
      .getByRole("button", { name: "Next fixtures", exact: true })
      .click();
  } else {
    assert(a.y + a.height <= b.y + 1 || a.x + a.width <= b.x + 1);
  }
}

async function checkAccordion(page) {
  const group = page.locator(".forma-accordion").first();
  const buttons = group.locator("button[aria-expanded]");
  const first = buttons.first();
  const panel = group.locator(".forma-fold").first();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await first.press("Enter");
  assert.equal(await first.getAttribute("aria-expanded"), "true");
  assert(
    await panel.evaluate((el) =>
      getComputedStyle(el).transitionProperty.includes("grid-template-rows"),
    ),
  );
  await panel.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished)),
  );
  assert(await panel.isVisible());
  await first.press("Space");
  assert(await panel.evaluate((el) => el.inert));
  await first.press("Enter");
  await buttons.nth(1).press("Space");
  assert.equal(await group.locator('[aria-expanded="true"]').count(), 1);
  await panel.waitFor({ state: "hidden" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await buttons.nth(1).press("Enter");
  assert.equal(
    await group.evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
}
