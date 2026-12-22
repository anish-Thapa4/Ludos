import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { matchState, normalize, withState } from "../src/data/normalize.mjs";
import { competitionPath } from "../src/data/routes.mjs";
import {
  matchLabel,
  inWindow,
  scored,
  activeFeeds,
  freshness,
  countdown,
  kickoff,
  nextGame,
  nextMatchday,
  scheduleFor,
} from "../src/utils/matchday.mjs";
import feed from "../snapshots/ger.1.json" with { type: "json" };

const now = feed.updated;
// Exercise the old format even when the daily refresh already supplies state.
const game = {
  date: new Date(now + 3600000).toISOString(),
  round: "league",
  done: false,
  teams: feed.games[0].teams,
};
const postponed = { ...game, status: "Postponed", timeTBD: true };
assert.equal(kickoff(postponed, false), "Postponed");
assert.equal(countdown(postponed, now), "");
assert.equal(kickoff({ ...game, timeTBD: true }, true), "TBD");
assert.equal(nextGame([postponed, game], now), game);
assert.equal(
  scheduleFor(
    [{ games: [game, game] }],
    game.teams.map((t) => t.id),
  ).length,
  1,
);
assert.deepEqual(nextMatchday([], now), []);
assert.deepEqual(nextMatchday([game], now), [game]);

for (const [type, state, detail] of [
  [{ name: "STATUS_SCHEDULED", state: "pre" }, "scheduled"],
  [
    { name: "STATUS_IN_PROGRESS", state: "in", shortDetail: "23'" },
    "live",
    "23'",
  ],
  [{ name: "STATUS_HALFTIME", state: "in" }, "live", "HT"],
  [
    { name: "STATUS_SECOND_HALF", state: "in", shortDetail: "67'" },
    "live",
    "67'",
  ],
  [{ name: "STATUS_FULL_TIME", completed: true }, "final"],
  [
    { name: "STATUS_FINAL_PEN", completed: true, detail: "After penalties" },
    "final",
    "pens",
  ],
  [{ name: "STATUS_FINAL_PEN", completed: true }, "final", "pens"],
  [{ name: "STATUS_FINAL_AET", completed: true }, "final", "AET"],
  [{ name: "STATUS_POSTPONED" }, "postponed"],
  [{ name: "STATUS_SUSPENDED", state: "in" }, "suspended"],
  [{ name: "STATUS_CANCELED" }, "cancelled"],
]) {
  const result = matchState({ type });
  assert.equal(result.state, state);
  assert.equal(result.detail, detail);
  assert.equal(withState(result).done, state === "final");
}
assert.equal(withState(postponed).state, "postponed");
assert.equal(withState({ ...game, done: true }).state, "final");
assert.equal(
  matchState({ type: { state: "in" }, displayClock: "69'" }).detail,
  "69'",
);
const at = Date.parse(game.date);
assert.equal(
  matchLabel(game, false, at + 1),
  kickoff(game, false) + " · Score updating…",
);
assert.equal(countdown(game, at + 1), "Score updating…");
assert.equal(matchLabel({ ...game, state: "live", detail: "HT" }), "LIVE · HT");
assert.equal(inWindow(game, at - 900001), false);
assert.equal(inWindow(game, at + 10800001), false);
for (const state of ["live", "suspended"]) {
  const late = {
    ...game,
    state,
    ...(state === "suspended" ? { status: "Suspended", timeTBD: true } : {}),
  };
  assert(inWindow(late, at + 4 * 3600000));
  assert(!inWindow(late, at + 6 * 3600000 + 1));
  assert(scored(late));
}
const mock = [
  { games: [game], updated: at - 120000 },
  { games: [postponed], updated: at },
];
assert.deepEqual(activeFeeds(mock, [], at), [0]);
assert(freshness(mock, [0], at, [0]).stale);
const event = {
  date: "2026-05-17T19:00Z",
  season: { year: 2025, slug: "league" },
  status: { type: { name: "STATUS_ABANDONED" } },
  competitions: [
    { competitors: game.teams.map((t) => ({ team: t, score: "0" })) },
  ],
};
const historic = normalize(
  "fra.1",
  2025,
  {
    events: [
      event,
      { ...event, status: { type: { name: "STATUS_CANCELLED" } } },
    ],
  },
  { events: [] },
  {
    children: [
      {
        standings: {
          entries: [{ team: { ...game.teams[0], logos: [{}] }, stats: [] }],
        },
      },
    ],
  },
  true,
);
assert.equal(historic.games.length, 1);
assert.equal(historic.games[0].state, "final");

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
const base = server.resolvedUrls.local[0];
const errors = [];
async function visit(
  path = "",
  state,
  locale = "en-US",
  serviceWorkers = "allow",
) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 760 },
    reducedMotion: "reduce",
    serviceWorkers,
    locale,
  });
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date(now));
  page.on("pageerror", (e) => errors.push(e.message));
  if (state)
    await page.addInitScript((data) => {
      if (!localStorage.ludos)
        localStorage.ludos =
          typeof data === "string" ? data : JSON.stringify(data);
    }, state);
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  return page;
}
const button = (p, name) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.ludos));
async function layout(p, name) {
  await p.evaluate(() => document.fonts.ready);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name,
  );
  assert(
    await p
      .locator("nav.forma-nav button")
      .evaluateAll(
        (buttons) =>
          buttons.length === 5 &&
          buttons.every((b) => b.scrollWidth <= b.clientWidth + 1),
      ),
    name + " nav",
  );
  await p.screenshot({ path: "/tmp/ludos-" + name + ".png" });
}
try {
  const p = await visit();
  await p.locator(".start-clubs").waitFor();
  await button(p, /^Preview league, Premier League/).waitFor();
  assert.equal(await p.locator(".club-grid button:visible").count(), 6);
  await layout(p, "start");
  await p.setViewportSize({ width: 1440, height: 900 });
  await layout(p, "wide");
  const statsLink = p.locator(".welcome-links a").filter({ hasText: "Stats" });
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await statsLink.hover();
  assert.equal(
    await statsLink
      .locator("svg:first-child path")
      .evaluateAll(
        (paths) =>
          paths.filter(
            (path) => getComputedStyle(path).animationName === "chart-rise",
          ).length,
      ),
    3,
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.evaluate(() => scrollTo(0, 0));
  await p.setViewportSize({ width: 360, height: 760 });
  await p.getByPlaceholder("Find your club").fill("Bayern München");
  await button(p, /^Bayern Munich Bundesliga/).press("Enter");
  await p.getByText("Bayern Munich added to My Clubs").waitFor();
  await button(p, /^Preview league, Bundesliga/).waitFor();
  assert.equal(await p.locator(".nav-count").innerText(), "1");
  await button(p, /See my matchday/).click();
  await p.locator(".personal-day").waitFor();
  await layout(p, "personal");
  assert.match(await p.locator(".feature").innerText(), /Bayern Munich/);
  assert.match(await p.locator(".feature-time").innerText(), /AM|PM/);
  assert(
    await p
      .locator(".last-score")
      .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
  );
  assert.equal(await p.locator(".demo-row[data-followed=true]").count(), 1);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator(".personal-day").waitFor();
  assert.equal(await p.locator(".start-clubs").count(), 0);
  await button(p, "Cups").click();
  await button(p, /^Choose a cup, DFB-Pokal/).waitFor();
  await button(p, "My Clubs").click();
  await button(p, "Track a club").click();
  const dialog = p.getByRole("dialog");
  assert.equal(
    await dialog.locator("h4").last().innerText(),
    "European competitions only",
  );
  assert.equal(await dialog.locator("h4").first().innerText(), "Popular clubs");
  assert.equal(await button(dialog, /^Arsenal Premier League/).count(), 1);
  await button(dialog, /^Arsenal Premier League/).click();
  await dialog.locator(".forma-notice").waitFor();
  await p.screenshot({ path: "/tmp/ludos-notice.png" });
  await dialog.getByText("Arsenal added to My Clubs").waitFor();
  await button(dialog, "View").click();
  await button(p, "Make Arsenal primary").click();
  await button(p, "Remove Arsenal").click();
  await button(p, "Undo").click();
  assert.equal((await stored(p)).primaryClub, "359");
  await layout(p, "clubs");
  const arsenalCup = p
    .locator(".favorite")
    .first()
    .locator(".club-cups a")
    .filter({ hasText: "FA Cup" });
  assert.equal(
    await arsenalCup.getAttribute("href"),
    competitionPath(5, feed.year, true),
  );
  assert.match(await arsenalCup.innerText(), /Third Round.*Bradford City/);
  await button(p, /^Arsenal Premier League details/).click();
  await p.locator(".favorite .record-bar").waitFor();
  await layout(p, "detail");
  await button(p, "Recent results").click();
  await p.locator(".favorite .recent-games").waitFor();
  await button(p, /^Arsenal Premier League details/).click();
  await button(p, /^Show schedule for Arsenal/).click();
  await button(p, /Filter Up next by club, Arsenal/).waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await button(p, "Home").click();
  await button(p, /Preview league, Premier League/).waitFor();
  assert.match(await p.locator(".feature").innerText(), /Arsenal/);
  await p.setViewportSize({ width: 1280, height: 900 });
  await layout(p, "personal-wide");
  await button(p, "Learn").click();
  await p.locator(".learn-hero").waitFor();
  await layout(p, "learn");
  await p.setViewportSize({ width: 360, height: 760 });
  await layout(p, "learn-mobile");
  assert.deepEqual(await p.locator(".guide-jumps button").allInnerTexts(), [
    "Quick reference",
    "Football handout",
  ]);
  await button(p, "Quick reference").click();
  const reference = p.locator('section[aria-label="Quick reference"]');
  const handout = p.locator('section[aria-label="Football handout"]');
  await reference.getByRole("heading", { name: "Try a score" }).waitFor();
  await button(reference, "Next").click();
  await reference
    .getByText("Reading the table", { exact: true })
    .filter({ visible: true })
    .last()
    .waitFor();
  await button(reference, /Increase text size/).click();
  assert.equal(
    await reference
      .locator(".lesson")
      .evaluate((el) => getComputedStyle(el).fontSize),
    "18px",
  );
  await button(p, "Football handout").click();
  await button(p, /^Football handout,/).click();
  await p.getByRole("option", { name: "Positions & formations" }).click();
  const pitch = p.getByRole("group", { name: "Starting eleven" });
  await pitch.waitFor();
  await p.locator("nav.mini").waitFor();
  const mini = await p.locator("nav.mini").boundingBox();
  assert(mini.width >= 260 && Math.abs(mini.x + mini.width / 2 - 180) < 1);
  for (const shape of ["4–4–2", "4–2–3–1", "4–3–3", "3–5–2"]) {
    await button(p, shape).click();
    assert.equal(await pitch.locator("button").count(), 11);
  }
  await button(pitch, /Wing-back/)
    .first()
    .click();
  assert.equal(await p.locator(".role-copy h3").innerText(), "Wing-back");
  await p.screenshot({ path: "/tmp/ludos-formation.png" });
  await p.setViewportSize({ width: 1280, height: 950 });
  await p.screenshot({ path: "/tmp/ludos-formation-wide.png" });
  await p.setViewportSize({ width: 320, height: 760 });
  await button(handout, /Increase text size/).click();
  assert.equal(
    await handout
      .locator(".lesson")
      .evaluate((el) => getComputedStyle(el).fontSize),
    "18px",
  );
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await button(handout, "Next").click();
  await button(p, "overlap").click();
  await p.getByRole("dialog", { name: "overlap" }).waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "detached" });
  await p.getByText("The holding midfielder", { exact: true }).click();
  await p.getByText(/Correct\./).waitFor();
  await p.setViewportSize({ width: 360, height: 760 });
  await p.evaluate(() => scrollTo(0, 0));
  await button(p, "Stats").click();
  await p.locator(".stats-tools").waitFor();
  await layout(p, "stats");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const sort = p.locator(".sort-direction");
  for (const direction of ["3px", "-3px"]) {
    await sort.hover();
    assert.deepEqual(
      await sort
        .locator("svg")
        .evaluate((el) => [
          getComputedStyle(el).animationName,
          getComputedStyle(el).getPropertyValue("--sort-offset").trim(),
        ]),
      ["sort-bounce", direction],
    );
    await sort.click();
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByPlaceholder("Find a club").focus();
  await button(p.locator(".club-shortcuts"), "Arsenal").click();
  await p.locator(".honours .club-cups").getByText("FA Cup").waitFor();
  await p.getByPlaceholder("Find a club").fill("Arsenal");
  for (const [label, amount] of [
    ["Domestic cups", 14],
    ["Europa League", 0],
    ["Champions League", 0],
  ]) {
    await button(p, /^Rank by,/).click();
    await p
      .getByRole("option", { name: label, exact: true })
      .and(p.locator("button"))
      .click();
    assert.equal(await p.locator(".rank-grid b").innerText(), String(amount));
  }
  await button(p, "Filters").click();
  await button(p, /Minimum trophy wins/).click();
  await p.getByRole("option", { name: "1+ wins", exact: true }).click();
  await p.getByText("No matching clubs.").waitFor();
  await button(p, "Reset search").click();
  await p.getByPlaceholder("Find a club").fill("ucl Bayern");
  await layout(p, "filtered");
  await p.getByPlaceholder("Find a club").press("Enter");
  await p
    .locator(".profile-heading h1")
    .filter({ hasText: "Bayern Munich" })
    .waitFor();
  await p.close();

  const empty = await visit("my-clubs/", {
    preferences: { design: "Frosted" },
    theme: 2,
  });
  await empty.locator(".club-grid").waitFor();
  await layout(empty, "empty-dark");
  await button(empty, "Settings").click();
  await button(empty, "By league").click();
  await empty.keyboard.press("Escape");
  await empty.reload({ waitUntil: "domcontentloaded" });
  await button(empty, /^Browse by league,/).click();
  await empty.getByRole("option", { name: "Bundesliga", exact: true }).click();
  await layout(empty, "empty-league");
  await button(empty, "Track a club").click();
  const picker = empty.getByRole("dialog");
  await picker.locator("h4").first().waitFor();
  assert.equal(
    await picker.locator("h4").first().innerText(),
    "Premier League",
  );
  await button(picker, /^Arsenal Premier League/).click();
  await button(picker, "View").click();
  await button(empty, "Remove Arsenal").click();
  await empty.screenshot({ path: "/tmp/ludos-undo.png" });
  await button(empty, "Undo").click();
  await empty.locator(".club-cups a").filter({ hasText: "FA Cup" }).click();
  await button(empty, /^Choose a cup, FA Cup/).waitFor();
  await empty.close();

  const skip = await visit();
  await button(skip, "Just exploring").click();
  await skip.reload({ waitUntil: "domcontentloaded" });
  await skip.locator(".overview").waitFor();
  assert.equal(await skip.locator(".start-clubs").count(), 0);
  await button(skip, "Standings").click();
  await button(skip, "Follow Arsenal").click();
  await button(skip, "View").click();
  await skip.locator(".favorite").waitFor();
  await skip.getByRole("link", { name: /Ludos\s*About/ }).click();
  await skip.locator(".about-hero").waitFor();
  assert.equal(
    await skip.locator(".brand-home img").getAttribute("src"),
    "./football.svg",
  );
  await skip.close();

  // These network fault tests require Playwright to intercept requests before
  // Cache Storage can answer. The worker itself is tested in pwa.mjs.
  const deep = await visit(
    competitionPath(2, feed.year),
    undefined,
    "en-US",
    "block",
  );
  await deep.locator(".row").first().waitFor();
  assert.equal(await deep.locator(".start-clubs").count(), 0);
  // Keep the archive pending until the loading indicator is visible.
  let release;
  const loading = new Promise((resolve) => {
    release = resolve;
  });
  await deep.route("**/archive/**", async (route) => {
    await loading;
    await route.continue();
  });
  await button(deep, /^Season,/).click();
  await deep.getByRole("option").nth(1).click();
  try {
    await deep.locator(".skeleton-line").first().waitFor();
  } finally {
    release();
  }
  await deep.locator(".row").first().waitFor();
  await deep.close();
  for (const design of ["Classic", "Frosted", "Terrace"]) {
    for (const theme of [1, 2]) {
      const page = await visit(
        "",
        {
          theme,
          preferences: { design, hour12: false },
          trackedClubs: ["132"],
          "view.league": 15,
          "view.cup": 11,
          clubPositions: {
            "1-132": {
              season: feed.season,
              rank: 8,
              points: 15,
              updated: now - 86400000,
            },
          },
        },
        "en-GB",
      );
      await page.locator(".personal-day").waitFor();
      await button(page, /Preview league, Ligue 1/).waitFor();
      assert.match(await page.locator(".movement").innerText(), /8th →/);
      assert.doesNotMatch(
        await page.locator(".feature-time").innerText(),
        /AM|PM/,
      );
      await layout(page, design + theme);
      assert.equal(
        await page.evaluate(() => document.getAnimations().length),
        0,
      );
      await page.close();
    }
  }
  // A new directory and a missing schedule must not hide an older score.
  const offline = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width: 360, height: 760 },
  });
  offline.setDefaultTimeout(10000);
  offline.on("pageerror", (e) => errors.push(e.message));
  await offline.clock.setFixedTime(new Date(now));
  await offline.addInitScript(
    (old) => {
      if (!localStorage.ludos)
        localStorage.ludos = JSON.stringify({
          preferences: { autoRefresh: false },
          snapshot1: old,
        });
    },
    {
      ...feed,
      updated: now - 60000,
      table: feed.table.map((team, i) =>
        i ? team : { ...team, name: "Saved team" },
      ),
    },
  );
  const schedule = "**/current/ger.1-*.json";
  await offline.route(schedule, (route) => route.abort());
  await offline.goto(base + competitionPath(1, feed.year), {
    waitUntil: "domcontentloaded",
  });
  await button(offline, "Retry").waitFor();
  await offline
    .locator(".row")
    .filter({ hasText: "Saved team" })
    .first()
    .waitFor();
  await offline.unroute(schedule);
  await button(offline, "Retry").click();
  await offline
    .locator(".row")
    .filter({ hasText: feed.table[0].name })
    .first()
    .waitFor();
  await offline.route("**/current/*.json", (route) => route.abort());
  await offline.reload({ waitUntil: "domcontentloaded" });
  await offline
    .locator(".row")
    .filter({ hasText: feed.table[0].name })
    .first()
    .waitFor();
  assert.equal(await button(offline, "Retry").count(), 0);
  await offline.close();
  for (const damaged of [
    "{",
    {
      trackedClubs: {},
      preferences: { name: 42 },
      reminders: { bad: null },
      snapshot0: { games: [null] },
      "view.league": [],
    },
  ]) {
    const recovered = await visit("", damaged);
    await recovered.locator(".start-clubs").waitFor();
    await button(recovered, "Settings").click();
    await recovered.getByRole("dialog").waitFor();
    const state = await stored(recovered);
    assert.equal(state.schemaVersion, 1);
    assert.deepEqual(state.trackedClubs, []);
    assert.equal(Object.hasOwn(state.preferences, "name"), false);
    await recovered.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "First visits, matchday, primary club, Undo and saved preferences passed",
  );
} finally {
  await browser.close();
  await server.close();
}
