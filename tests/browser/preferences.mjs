// Visit the build under a project subpath, then check saved state across reloads.
import assert from "node:assert/strict";
import { checkMobileNavigation, dismissDialog } from "./assertions.mjs";
import path from "node:path";
export async function checkPreferences(p, click, checkLayout) {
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
  await click("Leagues");
  await p.locator(".select .picker-trigger").first().click();
  await p.getByRole("option").first().click();
  const league = await p.locator(".select .picker-trigger").first().innerText();
  await checkMobileNavigation(p, 160);
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await p.setViewportSize({ width: 1440, height: 844 });
  // Wait for the desktop media-query change and its scroll reset.
  await p.locator(".league-tabs").waitFor();
  await p.waitForFunction(() => scrollY === 0);
  await p.evaluate(() => scrollTo({ top: 160, behavior: "instant" }));
  await p.locator("nav.mini").waitFor();
  assert.match(await p.locator("nav.mini").innerText(), /PL/);
  await p.evaluate(() => scrollTo(0, 0));
  await p.setViewportSize({ width: 390, height: 844 });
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
  await checkLayout("about");
  await click("My Clubs");
  await p.getByText("Who do you support?").waitFor();
  await checkLayout("empty");
  await click("Track a club");
  for (const name of ["Bayern Munich", "Arsenal"]) {
    await p
      .getByRole("dialog")
      .getByRole("button", { name: new RegExp("^" + name + " ") })
      .click();
  }
  await p.keyboard.press("Escape");
  await click("Settings");
  await p.getByRole("button", { name: /^Start page,/ }).click();
  await p.getByRole("option", { name: "My Clubs", exact: true }).click();
  await p.getByRole("button", { name: /^Standings rows,/ }).click();
  await p.getByRole("option", { name: "10", exact: true }).click();
  await p.getByRole("button", { name: /^Language,/ }).click();
  await p.getByRole("option", { name: "Español" }).click();
  await p.getByRole("dialog", { name: "Ajustes" }).waitFor();
  assert.equal(await p.locator("html").getAttribute("lang"), "es");
  await p.getByRole("button", { name: /^Idioma,/ }).click();
  await p.getByRole("option", { name: "English" }).click();
  await p.getByRole("dialog", { name: "Settings" }).waitFor();
  await click("Design");
  await p.getByRole("button", { name: /^Headings,/ }).click();
  await p.getByRole("option", { name: "Source Serif 4" }).click();
  await p.getByRole("button", { name: /^Body,/ }).click();
  await p.getByRole("option", { name: "Gamja Flower" }).click();
  await p.getByRole("button", { name: /^Headings, Source Serif 4/ }).waitFor();
  const family = (selector) =>
    p.locator(selector).evaluate((el) => getComputedStyle(el).fontFamily);
  assert.match(await family("body"), /Gamja Flower/);
  const headings = ".favorites h1, dialog h2, dialog .settings-group h3";
  for (const heading of await p.locator(headings).all()) {
    assert.match(
      await heading.evaluate((el) => getComputedStyle(el).fontFamily),
      /Source Serif 4/,
    );
  }
  await p.getByRole("button", { name: /^Headings,/ }).click();
  await p.getByRole("option", { name: "Gaegu" }).click();
  assert.match(await family(".favorites h1"), /^"?(Gaegu)"?,/);
  assert.match(await family("body"), /Gamja Flower/);
  await p.getByRole("button", { name: /^Headings,/ }).click();
  await p.getByRole("option", { name: "Source Serif 4" }).click();
  await p.getByRole("button", { name: /^Body,/ }).click();
  await p.getByRole("option", { name: "Bricolage Grotesque" }).click();
  await checkLayout("fonts");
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
  for (const mode of ["Dark", "Light"]) {
    await click(mode);
    assert.equal(
      await p.locator("html").getAttribute("data-design"),
      "Classic",
    );
    await checkLayout(mode);
  }
  await checkLayout("settings");
  await dismissDialog(p);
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
  await click("Schedule");
  await click("Past games");
  await p.locator(".match .score").first().waitFor();
  await click("Up next");
  await checkLayout("personal");
  await click("Clubs");
  await p.locator(".detail-toggle").first().click();
  const details = p.locator(".club-breakdown");
  await details.getByRole("button", { name: "Stats", exact: true }).click();
  await details.getByRole("button", { name: /^Competition,/ }).click();
  await p
    .getByRole("option", { name: "Champions League", exact: true })
    .click();
  await details.locator(".table-link").click();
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
  await click("View more · Bayern Munich");
  await click("Remove Bayern Munich");
  await click(/^(View more|Show less) · Arsenal$/);
  await click("Remove Arsenal");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByText("Who do you support?").waitFor();
}
