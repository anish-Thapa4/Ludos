# Developer guide

Start with the [local setup](../README.md#start-developing). Pick the page where the change is visible and open its entry in [src/pages](../src/pages). Follow the imported component or calculation from there. The [architecture guide](ARCHITECTURE.md) explains how data reaches the page.

## Find the right component

| Change | Open first | Related logic or styles |
| --- | --- | --- |
| Home before following a club | `pages/home/FootballOverview.jsx` | `pages/home/matchday.css` |
| Primary club and next match | `pages/home/YourMatchday.jsx` | `utils/useClubChanges.js` |
| Compact league table on Home | `pages/home/LeaguePreview.jsx` | `pages/home/preview.css` |
| Standings and simulator | `pages/leagues/Standings.jsx` and `components/StandingsRow.jsx` | `utils/season/` and `pages/leagues/simulator.css` |
| Day picker and score line | `components/MatchList.jsx` and `components/MatchRow.jsx` | `utils/matchday.mjs` and `styles/matches.css` |
| Cup stages and ties | `components/Bracket.jsx` and `components/CupTie.jsx` | `utils/rounds.mjs` and `styles/brackets.css` |
| Trophy filters and ranking | `pages/stats/RankingFilters.jsx` and `pages/stats/rankings.js` | `data/records.json` and `pages/stats/rankings.css` |
| Player list and details | `components/Players.jsx` and `components/PlayerRow.jsx` | `utils/players.mjs` and `components/Players.css` |
| Saved clubs and calendar | `pages/MyClubs.jsx` and `components/TrackedClub.jsx` | `app/useTrackedClubs.js` and `utils/calendar.mjs` |
| Lesson reader and exercises | `pages/learn/LessonReader.jsx` and `LessonBody.jsx` | `pages/learn/lessonContent.js` and `data/learn.mjs` |

All paths in this table start at `src/`. Keep short-lived state such as a filter in the closest component that needs it. Use shared state in `App` when the value must survive between pages. Put calculations that can run without a browser beside the feature or in `utils/` if multiple pages use them.

For example, to change a suspended match label, edit `matchLabel` in [matchday.mjs](../src/utils/matchday.mjs). Check `tests/matchday.mjs` and `tests/live.mjs`. Only change [normalize.mjs](../src/data/normalize.mjs) if the provider status is being interpreted incorrectly. That affects future snapshots as well as live requests.

## Change a theme or layout

- Begin with [tokens.css](../src/styles/tokens.css) for surfaces, text, borders and shadows. Check light, dark and system mode. Terrace overrides live in [terrace.css](../src/styles/terrace.css). Frosted loads [glass.css](../src/styles/glass.css) on demand.
- [global.css](../src/styles/global.css) sets the order of Tailwind, fonts and shared rules. [main.jsx](../src/main.jsx) imports Forma, motion, dashboard, navigation icon and feedback styles in sequence. Preserve the layer order when moving a selector. The reset runs before Forma and Ludos overrides.
- Import page styles from the lazy page entry. Keep selectors scoped to the owning view since loaded CSS can remain active after navigation. For Tailwind `@apply` in a separate sheet, follow the `@reference` in [profile.css](../src/pages/stats/profile.css). It provides the theme without emitting global styles twice.
- Check [responsive.css](../src/styles/responsive.css), the page's own media queries and the `800px` navigation breakpoint. Test both sides of a breakpoint, long team names, dense mode, keyboard focus and reduced motion. Transition rules live in `styles/motion.css` and `styles/interaction-motion.css`.
- The design picker, accents and fonts use [appearance.js](../src/utils/appearance.js). Update [fonts.js](../src/utils/fonts.js) for optional faces. [usePreferences.js](../src/utils/usePreferences.js) applies root attributes and Forma settings. Keep the saved choices valid when renaming a label.

Forma is installed from a versioned archive in `vendor/`. [forma.mjs](../scripts/forma.mjs) separates reader styles from shared controls. For an intentional upgrade, run `npm pack` in the matching Forma checkout, copy its archive into `vendor/` and install it with `npm install ./vendor/<archive>.tgz`. Review the lockfile, styles and route sizes with the archive.

## Add a competition

1. Append a row to [competitions.mjs](../src/data/competitions.mjs) with the ESPN code, full name and compact label. Array positions are saved IDs. Inserting or sorting rows would change existing selections and cache keys.
2. Add a league ID to `domestic` or a European competition to `european`. European entries also appear in Cups. Other entries default to cups. Update `domesticCup` when a primary club should suggest a different cup. Check slug uniqueness in [routes.mjs](../src/data/routes.mjs).
3. Supply a validated initial `snapshots/<code>.json` for the same year as the other files. The normal updater reads every previous file first. To bootstrap a single **new** code, use this from the project root after adding the row. Replace the placeholder and run with network access.

```sh
CODE='new.espn.code' node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from "node:fs"
import { codes } from "./src/data/competitions.mjs"
import { loadSeason } from "./scripts/espn.mjs"
import { validateSnapshot } from "./scripts/snapshot-io.mjs"

const code = process.env.CODE
if (!codes.includes(code)) throw Error("Register the competition first")
const { year } = JSON.parse(readFileSync("snapshots/eng.1.json", "utf8"))
const feed = validateSnapshot(await loadSeason(code, year), code, year)
writeFileSync("snapshots/" + code + ".json", JSON.stringify(feed), { flag: "wx" })
JS
```

4. The exclusive write protects existing snapshots. Review team IDs, dates and competition stages. Check archive availability before running `npm run archive`. Document any missing editions in the archive script and tests. Check player coverage for a new league and review competition-specific copy, translations and counts.
5. Run the full checks and open both current and historical links in production preview. Verify the selector, direct URL, calendar and club profile. Check saved settings from an older build in a disposable browser profile.

## Add a feature or setting

**New route.** Append a stable `Page` ID and matching `pages` row in [routes.mjs](../src/data/routes.mjs). Connect the lazy view in [PageView.jsx](../src/app/PageView.jsx), update [Navigation.jsx](../src/components/Navigation.jsx) and check [useRouter.js](../src/utils/useRouter.js) for direct links and Back. Include the page in [pages.mjs](../scripts/pages.mjs), [budget.mjs](../scripts/budget.mjs) and static route tests. Decide whether it belongs in the sitemap.

**Saved preference.** Add a default in `usePreferences.js` and a field in [types.d.ts](../src/data/types.d.ts). Validate just that field in [migrate.mjs](../src/data/migrate.mjs). Wire the control through `SettingsPanel.jsx` or `GeneralSettings.jsx`. Exercise missing, invalid and older values in `tests/storage.mjs`. Resetting preferences must preserve clubs and reminders.

**Learn content.** Keep stable lesson IDs in [learnProgress.mjs](../src/data/learnProgress.mjs). Update lesson definitions, key points and quizzes together. Quiz answers use zero-based choice indexes. Keep the reading material in the lazy page so saved progress can be validated on startup without downloading the handbook.

**Text.** `tr("English label")` looks up that exact key in [locales](../src/locales). Update the German, Spanish, French and Portuguese catalogs when changing a translated key. The fallback is the original string.

Finish with the [release checks](../README.md#check-a-change) and [visual comparison](MAINTENANCE.md#compare-two-builds) for UI changes. When adding a test file, include it in the explicit `test` or `test:snapshots` command in [package.json](../package.json).
