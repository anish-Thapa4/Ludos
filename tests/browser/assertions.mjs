// Shared assertions for schedule ordering and animated controls.
import assert from "node:assert/strict";
import bundesliga from "../../snapshots/ger.1.json" with { type: "json" };
export async function checkMobileNavigation(page, offset) {
  await page.evaluate(
    (y) => window.scrollTo({ top: y, behavior: "instant" }),
    offset,
  );
  await page.waitForFunction(() => scrollY > 90);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const nav = page.locator("main nav.forma-nav");
  assert.equal(await nav.getByRole("button").count(), 4);
  assert(
    await nav.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return (
        getComputedStyle(el).position === "fixed" &&
        box.bottom <= innerHeight &&
        box.top > innerHeight - 100
      );
    }),
  );
}

// Check the production build with both motion preferences and interrupted transitions.
export async function checkMotion(page, click) {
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

export async function checkSchedule(container) {
  const next = container.locator(".next-games");
  await next.locator("time").first().waitFor({ state: "attached" });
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

export async function checkAccordion(page) {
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

// Closing the popup queues history.back() after unmount. Starting a new
// navigation before that traversal finishes can abort the new request.
export async function dismissDialog(page) {
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  await page.waitForFunction(() => !history.state?.popup);
}
