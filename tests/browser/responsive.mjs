// Development server checks exercise the desktop and mobile layout boundary.
import assert from "node:assert/strict";
import bundesliga from "../../snapshots/ger.1.json" with { type: "json" };
import { checkAccordion, checkSchedule } from "./assertions.mjs";
export async function checkResponsive(p, checkLayout) {
  // League row and tooltip checks below use the Bundesliga snapshot.
  await p
    .getByRole("button", { name: /^Preview league, Premier League/ })
    .click();
  await p.getByRole("option", { name: "Bundesliga" }).click();
  await p.getByRole("button", { name: "Standings", exact: true }).click();
  await p.locator(".ludos-home .demo-more").click();
  await p.waitForSelector(".row", { timeout: 8000 });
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
  await checkLayout("home");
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

  const footer = p.locator("footer.forma-footer");
  assert.deepEqual(await footer.locator("nav a").allInnerTexts(), [
    "International",
    "Planner",
    "About",
    "Learn",
    "Preferences",
  ]);
  assert(
    await footer.evaluate(
      (el) =>
        el.getBoundingClientRect().top + scrollY > innerHeight &&
        getComputedStyle(el.parentElement).position === "static",
    ),
  );
  await footer.getByRole("link", { name: "Preferences" }).click();
  await p.getByRole("dialog", { name: "Settings" }).waitFor();
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));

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
  assert.equal(await segments.locator("button").count(), 7);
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
  await checkLayout("sheet");
  assert(
    await p
      .getByRole("option")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft) >= 10),
  );
  await p.keyboard.press("End");
  assert.equal(await p.locator('[role="option"]:focus').count(), 1);
  await p.keyboard.press("Escape");
  for (const name of ["Cups", "Home", "Learn", "Leagues"]) {
    if (name === "Learn") {
      await footer.getByRole("link", { name, exact: true }).click();
    } else {
      await p.getByRole("button", { name, exact: true }).first().click();
    }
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
    await checkLayout(name);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await checkLayout("desktop");
  await p.locator(".row .standing-toggle").first().click();
  await checkLayout("desktopExpanded");
  await checkSchedule(p.locator(".expanded"));
  assert(await p.locator(".expanded").evaluate((el) => el.offsetHeight < 410));
  await p.evaluate(() => scrollTo(0, 0));
  await p.getByRole("button", { name: "Home", exact: true }).click();
  await p.locator('.welcome-links a[href="./stats/"]').click();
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
    await checkLayout("stats" + width);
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
  for (const name of ["Home", "My Clubs", "Leagues"]) {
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
}
