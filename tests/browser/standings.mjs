// Continue in the same profile after the preferences checks have cleared the clubs.
import assert from "node:assert/strict";
import {
  checkMobileNavigation,
  checkMotion,
  checkSchedule,
} from "./assertions.mjs";
export async function checkStandings(p, click, checkLayout) {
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
  await checkLayout("scrolled-list");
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
  await checkLayout("bayern");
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
  await checkLayout("expanded");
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
  await checkLayout("results");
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
  await checkLayout("all");
  await click("Settings");
  await p.getByRole("switch").first().click();
  await click("Design");
  await click("Dark");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.keyboard.press("Escape");
  await click("Leagues");
  await click("Table");
  await p.setViewportSize({ width: 320, height: 720 });
  // The previous layout can still contribute scroll width during the transition.
  await p.waitForFunction(
    () => document.documentElement.scrollWidth === innerWidth,
    undefined,
    { timeout: 1000 },
  );
  await checkLayout("dark");
  await checkMobileNavigation(p, 720);
  await click("Top");
  await p.waitForFunction(() => scrollY === 0);
  await checkMotion(p, click);
}
