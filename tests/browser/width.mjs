import assert from "node:assert/strict";

// Capture images only in test:visual. Keep overflow coverage in every journey.
export async function checkWidth(page, view) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert.equal(overflow, 0, view + " overflows the viewport");
}
