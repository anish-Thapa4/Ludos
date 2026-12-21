# Ludos 1.2 — Quality Release Instructions

**For:** Codex, building in the existing Ludos folder
**Baseline:** `main` at `3b562a0` (Step 2 + Step 2.5, live)
**Release theme:** No new surfaces. Make the existing product trustworthy, fast, accessible, and safe to deploy.
**One-line goal:** A visitor during a live match, on a mid-range phone, on mobile data, sees correct match states quickly — and no broken build can reach them.

---

## Why 1.2 exists (evidence from the 21 Dec 2026 audit)

- Today's matches displayed **"Awaiting result" with no kickoff time** during play (`src/components/Matchday.jsx`, `src/utils/matchday.mjs`): the data model only knows `done`, `status` (Postponed/Suspended), and `timeTBD`. There is no live state.
- Main JS bundle is **785 kB minified / 150 kB gzip**; CSS is 132 kB / 29 kB gzip. Page-level splitting exists, but all competition snapshots and Forma ship in the initial chunk.
- The deploy workflow (`.github/workflows/pages.yml`) **never runs `npm test`**; pushes and the daily data cron deploy untested.
- `package.json` version still reads **1.1.0** after two feature releases. No lint, no typecheck, Playwright is a production dependency, both Forma 0.1.3 and 0.2.0 tarballs sit in `vendor/`.
- `src/App.jsx` is 616 lines (preferences + routing + refresh + modals + tracking); 46 magic-number references (`page === 4`, `stats[8]`); ~4,700 lines of CSS across eight files.
- Tables are divs without table semantics; no automated accessibility checks.
- No `AGENTS.md` or `docs/` in the repo, so agent context resets every session.

## Non-goals for 1.2 (do not build these)

- No new competitions, pages, themes, fonts, or settings.
- No accounts, cloud sync, push notifications, analytics, PWA, calendar export (that is 1.3).
- No NotesOnGo/DriveOnGo integration (that is 2.0).
- No visual redesign. If a screenshot changes, it should be because a state became clearer, not because the style moved.
- No framework migration. React + Vite + Forma stay.

## Hard rules (apply to every slice)

1. Never reorder `codes`/`competitionNames` in `src/data/competitions.mjs`. Indexes are baked into saved preferences. Append only.
2. Never break existing local-storage state: tracked clubs, primary club, preferences, themes, reminders, snapshots, onboarding flag. New keys are additive with safe defaults; schema changes need a migration and a test with old-shaped data.
3. Do not edit `vendor/`, `snapshots/`, or `public/archive/` except where a slice explicitly says so (Slice 1 removes the stale Forma tarball; Slice 3 may change how snapshots are packaged, not their content).
4. No new dependencies without asking, except dev-only tooling named in a slice (axe, Lighthouse CI, ESLint).
5. Mobile first: 360px, no horizontal overflow, no nested-scroll traps, light + dark, Classic/Frosted/Terrace, reduced motion.
6. Every slice: smallest change that satisfies it, `npm test` green, screenshots for UI changes, README updated if behaviour changed, one commit with the message given.

## Setup (once, before Slice 1)

```bash
git status            # clean tree required
git switch main && git pull
git switch -c release-1.2-quality
mkdir -p docs
```

- Copy this file to `docs/ludos-1.2-quality-release-instructions.md`.
- Add `AGENTS.md` at repo root: project summary, read-first pointers (README + this file), the hard rules above, and the per-task workflow (plan → smallest change → `npm test` → 360px + desktop screenshots light/dark → summary with anything unverified named).
- Commit: `Add 1.2 quality release instructions and agent rules`

Work slice by slice, one fresh Codex session and one commit per slice, in order. Slice 1 goes first so every later slice is protected by CI.

---

## Slice 1 — CI gate and release hygiene

**Problem:** Production deploys untested code and untested daily data.

**Do:**
- Add a CI workflow (or extend `pages.yml`) so **deploy requires**: `npm ci`, `npm run build`, `node tests/seasons.mjs`, `node tests/matchday.mjs`, `node tests/browser.mjs` (install Chrome for Playwright in CI). The scheduled daily refresh must pass the same gate before deploying; if tests fail, keep serving the last good build and fail the run visibly.
- Add `lint` and `format:check` scripts (ESLint flat config for React/hooks; Prettier is already a devDependency). Fix or explicitly baseline existing violations — do not reformat the whole repo in this slice.
- Move `playwright` to `devDependencies`. Fill in `package.json` `description` and `keywords`. Remove `vendor/anish-thapa4-forma-0.1.3.tgz` (0.2.0 is the used version) after confirming nothing references it.
- Add `CHANGELOG.md` with entries for 1.1.0, Step 2, Step 2.5 (reconstructed from git log) and an Unreleased section for 1.2. Do **not** bump the version yet; that happens in Slice 6.

**Acceptance:**
- [ ] A deliberately failing test blocks deploy in CI (verify on the branch, then revert the deliberate failure).
- [ ] Daily cron path runs the same gate.
- [ ] `npm run lint` and `npm run format:check` pass or have a documented, shrinking baseline.
- [ ] Production install (`npm ci --omit=dev` + build) still works.

**Commit:** `1.2: CI gate, lint, and release hygiene`

**Codex prompt:**
```text
Read AGENTS.md and docs/ludos-1.2-quality-release-instructions.md, Slice 1 only.
Implement the CI gate and release hygiene exactly as specified. Do not change
any user-facing behaviour. Prove the gate blocks a failing test, then revert
the deliberate failure. Report workflow files changed and CI evidence.
```

---

## Slice 2 — Match states and data freshness (the trust slice)

**Problem:** Ludos cannot represent a match in progress. `normalize.mjs` keeps only `done`, Postponed/Suspended, and `timeTBD`; the UI invents "Awaiting result" and hides the kickoff time.

**Do:**
- Extend the normalized game model in `src/data/normalize.mjs` with an explicit state, derived from ESPN `status.type` (`name`, `state`, `completed`, `detail`/`shortDetail`, clock where available):
  - `scheduled` (with kickoff time, or TBD)
  - `live` (with minute/period detail when ESPN provides it, e.g. `67'`, `HT`)
  - `final` (FT, plus pens/extra-time note where present)
  - `postponed` / `suspended` / `cancelled` (cancelled stays excluded as today)
  - Keep `done` as a derived convenience (`state === "final"`) so existing code and archives keep working. Archive files must still load; missing state in old data derives from `done`/`status`/`timeTBD`.
- UI rules everywhere a match renders (Home Today strip, Your Matchday, My Clubs schedule, MatchList, Bracket/CupTie, club profiles):
  - Kickoff time is **always** shown for scheduled matches; never replaced by a vague label.
  - Live matches show score + live detail (minute/HT) with a clear LIVE treatment that does not rely on colour alone.
  - "Awaiting result" is deleted. If kickoff passed but data has not updated, show kickoff time + "Score updating…" and trigger a refresh (below).
  - Freshness is visible in plain language: "Updated 2 min ago" / "Updated 00:13" with a stale treatment when data is older than the refresh cadence during match windows.
- Refresh behaviour:
  - On tab becoming visible, if any tracked/today match is in its window (kickoff −15 min to +3 h) and data is older than 60 seconds, refresh those competitions.
  - While the page is open and a relevant match is live or imminent, poll at most every 60 seconds, only the needed competitions, with backoff on failure and a hard stop when no match is in window. Respect `document.hidden` (no polling in background tabs) and the existing auto-refresh preference.
  - A failed refresh keeps last good data and says so; it never blanks scores.
- Tests: unit-style fixtures for normalize state mapping (scheduled, live 1st/2nd half, HT, FT, pens, postponed, suspended, abandoned historical case already handled) and matchday label logic; extend `tests/matchday.mjs`. Include a simulated "kickoff passed, feed stale" case.

**Acceptance:**
- [ ] No screen can render "Awaiting result" or hide a known kickoff time.
- [ ] A live match shows score + minute/HT on Home, My Clubs, and the league/cup views.
- [ ] Returning to the tab during a match updates scores without manual refresh; background tabs do not poll.
- [ ] Archives and old saved snapshots still load; form guides and tables unchanged for completed matches.
- [ ] Screenshots: scheduled, live, HT, FT, postponed at 360px, light + dark (fixtures may be mocked for screenshots; say so).

**Commit:** `1.2: match states, live scores, and freshness`

**Codex prompt:**
```text
Read AGENTS.md and docs/ludos-1.2-quality-release-instructions.md, Slice 2 only.
First reply with a plan: the state model, where ESPN status fields come from,
every component that renders a match, and the polling/refresh design with its
stop conditions. Wait for approval. Then implement, with normalize/matchday
tests for every state including stale-feed. Do not add new pages or settings.
```

---

## Slice 3 — Performance budget

**Problem:** 785 kB main JS (150 kB gzip) + 132 kB CSS before first paint content is usable; snapshots for all 20 competitions ship upfront.

**Targets (initial route, gzip, measured from build output + a local Lighthouse run):**
- Initial JS ≤ **120 kB gzip** (from 150), initial CSS ≤ **24 kB gzip** (from 29).
- No route loads another route's page chunk.
- Lighthouse mobile (local, throttled): Performance ≥ 90 on Home and a league page; CLS < 0.05; LCP element is text/hero, not a late crest or font swap.

**Do (in this order, stop when targets are met):**
- Analyse the main chunk first and report what is actually in it (snapshots vs Forma vs app code vs fonts) before changing anything.
- Serve current-season competition data as separate cacheable JSON (per competition, content-hashed or versioned) fetched on demand, keeping: static SEO pages unchanged, first paint with skeleton/hero, offline-of-last-visit behaviour no worse than today, and the daily refresh pipeline intact. Preload only the default/primary competition.
- Lazy-load non-default font families: only Bricolage + Instrument Sans load upfront; Source Serif/Gaegu/Gamja and retired faces load when selected in Settings. Remove font packages nothing references.
- Crest images: explicit width/height everywhere (no CLS), `loading="lazy"` below the fold, preconnect to the ESPN CDN.
- Add a bundle-budget check to CI (script reading build output; fail if initial JS/CSS gzip exceeds targets) so the win cannot silently regress.

**Acceptance:**
- [ ] Before/after numbers in the PR/commit summary: chunk sizes gzip, Lighthouse mobile scores for Home + one league page.
- [ ] Budget check runs in CI and fails when exceeded (prove it once).
- [ ] No visual change in screenshots at 360px/desktop, light/dark; no layout shift from crests/fonts.
- [ ] Deep links, archives, share pages, and saved-state loading still work with data fetched lazily (test a cold deep link to a cup archive).

**Commit:** `1.2: performance budget — lazy data and fonts`

**Codex prompt:**
```text
Read AGENTS.md and docs/ludos-1.2-quality-release-instructions.md, Slice 3 only.
First reply with a bundle analysis: what makes up the 785 kB main chunk, and
your plan to reach 120 kB gzip initial JS / 24 kB gzip CSS with the least
risk. Wait for approval. Then implement, add the CI budget check, and report
before/after sizes and Lighthouse mobile numbers. No visual redesign.
```

---

## Slice 4 — Accessibility pass

**Problem:** Good intentions (aria labels, letters beside form colours), no verification; tables are divs.

**Do:**
- Add axe (dev-only) to the browser tests: Home (fresh + tracked), Leagues table, Cups bracket, My Clubs, Stats, Learn, Settings sheet, club picker. Zero critical/serious violations; document any accepted moderate findings in the test file with reasons.
- Table semantics: standings and Stats rankings expose proper table/row/cell semantics (real `<table>` where feasible, otherwise correct ARIA roles) with column headers a screen reader can announce (Pos, Team, P, GD, Pts, Form).
- Sheets/dialogs/pickers: focus moves in on open, is trapped while open, returns to the trigger on close, Esc closes. Toasts announce via `aria-live` without stealing focus.
- Keyboard: full journey without a mouse — nav, picker search + select, table row expand, bracket rounds, Settings. Visible focus indicator in every theme.
- Contrast: check lavender-on-zinc and muted text in Classic/Frosted/Terrace, light + dark, against WCAG AA for text; fix tokens, not one-off colours.
- Touch targets ≥ 44px for primary actions on mobile; 200% zoom with no horizontal scroll or clipped controls; reduced-motion honoured in new match-state/live treatments (no pulsing LIVE dot under reduced motion).

**Acceptance:**
- [ ] Axe checks run in CI via the browser tests; report attached.
- [ ] Keyboard-only and VoiceOver/NVDA spot-check notes recorded in the commit summary (what was tested, what was found, what was fixed).
- [ ] Screenshots of focus states at 360px; zoomed layout verified.

**Commit:** `1.2: accessibility — semantics, focus, contrast, axe in CI`

**Codex prompt:**
```text
Read AGENTS.md and docs/ludos-1.2-quality-release-instructions.md, Slice 4 only.
Add axe to the browser tests first and report current violations before fixing.
Then fix semantics, focus management, keyboard journeys, and contrast tokens.
No visual redesign beyond what accessibility requires; screenshot any change.
```

---

## Slice 5 — Architecture guardrails (no behaviour change)

**Problem:** Magic numbers and an unversioned storage shape make every future Codex session risky.

**Do:**
- Replace page-number comparisons with named route/page constants from `src/data/routes.mjs` (single source of truth). Replace `stats[n]` index access with named accessors (e.g. `points(team)`, `rank(team)`) defined beside the normalize shape. Competition indexes themselves do not move.
- Introduce a storage schema version: one versioned envelope or a `schemaVersion` key, a migration function that upgrades today's shapes, and tests loading fixtures shaped like 1.1.0/Step 2 saved state (tracked clubs, primary club, preferences, reminders, onboarding, snapshots). Corrupt/partial storage must fall back to defaults, never white-screen.
- Add JSDoc typedefs (or a `types.d.ts` with `checkJs` on the data layer only) for Competition, Game (with Slice 2 states), Team, Preferences. Wire `npm run typecheck` into CI for that scope. Full TypeScript migration is out of scope.
- Extract from `App.jsx` only what is cleanly separable without behaviour change (e.g. preferences hook, refresh hook) if it reduces risk; if extraction looks risky, say so and skip it — guardrails matter more than line count.

**Acceptance:**
- [ ] `grep` shows no remaining `page === <number>` or raw `stats[<number>]` outside the accessor definitions.
- [ ] Old-shape storage fixtures load and migrate; corrupt storage recovers to defaults with the site usable.
- [ ] `npm run typecheck` passes in CI; full test suite and screenshots unchanged.

**Commit:** `1.2: named routes/stats, versioned storage, data-layer types`

**Codex prompt:**
```text
Read AGENTS.md and docs/ludos-1.2-quality-release-instructions.md, Slice 5 only.
This is a no-behaviour-change slice. Named constants/accessors, versioned
storage with migration tests using old-shaped fixtures, and data-layer types
in CI. If any extraction from App.jsx looks risky, skip it and explain why.
```

---

## Slice 6 — Release

- Bump version to **1.2.0** in `package.json`; finalise `CHANGELOG.md` (user-facing summary: live match states, faster first load, accessibility, reliability — no internal jargon).
- README: update "How it works" (data freshness/polling, performance approach), remove anything 1.2 made untrue.
- Full acceptance run (below) on the branch; phone check by Saffron (360px-class device, real saved clubs, during or simulating a match window).
- Merge to `main`, watch the gated deploy, verify live: home, a league, a cup, Stats club page, share preview, sitemap.
- Tag `v1.2.0`.

**Commit:** `Ludos 1.2.0 — quality release`

---

## Final acceptance checklist (all must pass before merge)

- [ ] CI gate blocks a failing test; daily cron deploys only through the gate.
- [ ] Live/HT/FT/postponed states render correctly everywhere matches appear; kickoff times never hidden; "Awaiting result" is gone.
- [ ] Tab-return refresh and 60-second in-window polling work; background tabs do not poll; failures keep last good data with an honest message.
- [ ] Initial JS ≤ 120 kB gzip, CSS ≤ 24 kB gzip, enforced in CI; Lighthouse mobile Performance ≥ 90, CLS < 0.05 on Home + a league page.
- [ ] Axe: zero critical/serious on the covered pages; keyboard journey and focus management verified; AA contrast in all themes.
- [ ] No magic page/stat numbers outside accessors; old saved state migrates; corrupt storage recovers.
- [ ] Existing users: tracked clubs, primary club, preferences, themes, reminders, onboarding state all preserved.
- [ ] Version 1.2.0, changelog, README truthful, tag created after live verification.

## What 1.2 deliberately leaves for later

- **1.3 Retention:** privacy-friendly analytics (star rate, 7-day return), calendar `.ics` export, shareable tracking link, PWA install with the Colosseum-arch icon, per-club share cards, custom-domain decision.
- **2.0 DriveOnGo:** shared shell/preferences across Ludos + NotesOnGo, matchday-journal deep links ("Add note" on a fixture/result opens NotesOnGo prefilled), shared export envelope.
- **Coverage:** a new competition only when analytics show users bouncing for it.
