# Developer guide

Start with the [local setup](../README.md#start-developing). Pick the page where the change is visible and open its entry in [src/pages](../src/pages). Follow the imported component or calculation from there. The [architecture guide](ARCHITECTURE.md) explains how data reaches the page.

[Find a component](#find-the-right-component) · [Find CSS](#find-the-css-for-a-ui-element) · [Change a theme or layout](#change-a-theme-or-layout)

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
| Player list and details | `components/Players.jsx` and `components/PlayerRow.jsx` | `utils/players.mjs` and `styles/Players.css` |
| Saved clubs and calendar | `pages/MyClubs.jsx` and `components/TrackedClub.jsx` | `app/useTrackedClubs.js` and `utils/calendar.mjs` |
| Lesson reader and exercises | `pages/learn/LessonReader.jsx` and `LessonBody.jsx` | `pages/learn/lessonContent.js` and `data/learn.mjs` |

All paths in this table start at `src/`. Keep short-lived state such as a filter in the closest component that needs it. Use shared state in `App` when the value must survive between pages. Put calculations that can run without a browser beside the feature or in `utils/` if multiple pages use them.

For example, to change a suspended match label, edit `matchLabel` in [matchday.mjs](../src/utils/matchday.mjs). Check `tests/matchday.mjs` and `tests/live.mjs`. Only change [normalize.mjs](../src/data/normalize.mjs) if the provider status is being interpreted incorrectly. That affects future snapshots as well as live requests.

## Find the CSS for a UI element

**Start with what you see on screen.** Shared and component styles live in [src/styles](../src/styles). Page-specific styles live beside their views in [src/pages](../src/pages). A component can also set spacing, alignment or color directly through Tailwind classes in its JSX.

### Shared UI and components

| What you want to change | Open first | Also check |
| --- | --- | --- |
| Football logo, Ludos name and About link | [navigation.css](../src/styles/navigation.css) for image size and header spacing | [dashboard-details.css](../src/styles/dashboard-details.css) for `.brand-home` and hover rotation. [Navigation.jsx](../src/components/Navigation.jsx) loads [football.svg](../public/football.svg). |
| Navbar position and mobile bottom spacing | [navigation.css](../src/styles/navigation.css) for `--nav-bottom` and `--nav-clearance` | [controls.css](../src/styles/controls.css) for sticky positioning. [useNavigation.js](../src/app/useNavigation.js) controls collapse on scroll. |
| Nav buttons, badges and icon animations | [navigation-icons.css](../src/styles/navigation-icons.css) | [feedback.css](../src/styles/feedback.css) for the desktop compact bar |
| Footer and footer links | [LudosFooter.css](../src/styles/LudosFooter.css) | [LudosFooter.jsx](../src/components/LudosFooter.jsx) for link labels and update text |
| Buttons, cards, pills and tabs | [controls.css](../src/styles/controls.css) | [forma.css](../src/styles/forma.css) for Forma overrides and [responsive.css](../src/styles/responsive.css) for sizing |
| Settings, dropdowns and picker sheets | [SettingsPanel.css](../src/styles/SettingsPanel.css) and [Dropdown.css](../src/styles/Dropdown.css) | [pickers.css](../src/styles/pickers.css) for sheet positioning |
| Club selection and onboarding | [ClubPicker.css](../src/styles/ClubPicker.css) | [feedback.css](../src/styles/feedback.css) for search results and confirmations |
| Page headings, update status and share controls | [dashboard.css](../src/styles/dashboard.css) | [dashboard-details.css](../src/styles/dashboard-details.css) for dates and day strips |
| Club badges and loading placeholders | [feedback.css](../src/styles/feedback.css) for `.crest-loading` | [dashboard-details.css](../src/styles/dashboard-details.css) for `.crest-fallback` and [ClubCrest.jsx](../src/components/ClubCrest.jsx) for failed images |
| Table rows, form and expanded standings | [standings.css](../src/styles/standings.css) | [StandingDetails.css](../src/styles/StandingDetails.css) for row columns and details |
| Scores, fixtures and match cards | [matches.css](../src/styles/matches.css) | [match-panels.css](../src/styles/match-panels.css) for club games and accordions |
| Cup brackets and club trophies | [brackets.css](../src/styles/brackets.css) | [clubs.css](../src/styles/clubs.css) for club competitions |
| Player list and totals | [Players.css](../src/styles/Players.css) | [Players.jsx](../src/components/Players.jsx) |
| Toasts, reminders and Back to top | [feedback.css](../src/styles/feedback.css) for `.club-toast` and overlap rules | [matches.css](../src/styles/matches.css) for `.alert-notice` and [forma.css](../src/styles/forma.css) for `.top` |
| Typography, colors and theme variants | [base.css](../src/styles/base.css) and [tokens.css](../src/styles/tokens.css) | [terrace.css](../src/styles/terrace.css) and [glass.css](../src/styles/glass.css) |
| Transitions and reduced motion | [motion.css](../src/styles/motion.css) | [interaction-motion.css](../src/styles/interaction-motion.css) |

### Page-specific styles

| Page | Files |
| --- | --- |
| Home | [home/matchday.css](../src/pages/home/matchday.css) and [home/preview.css](../src/pages/home/preview.css) |
| Leagues | [leagues/layout.css](../src/pages/leagues/layout.css), [leagues/fixtures.css](../src/pages/leagues/fixtures.css) and [leagues/simulator.css](../src/pages/leagues/simulator.css) |
| My Clubs | [my-clubs/layout.css](../src/pages/my-clubs/layout.css) and [my-clubs/fixtures.css](../src/pages/my-clubs/fixtures.css) |
| Stats | [stats/profile.css](../src/pages/stats/profile.css), [stats/rankings.css](../src/pages/stats/rankings.css) and [stats/leaderboard.css](../src/pages/stats/leaderboard.css) |
| Learn | [learn/reader.css](../src/pages/learn/reader.css), [learn/exercises.css](../src/pages/learn/exercises.css) and [learn/responsive.css](../src/pages/learn/responsive.css) |
| Cups and About | [cups.css](../src/pages/cups.css) and [about.css](../src/pages/about.css) |

### Trace a style in Chrome and VS Code

1. Right-click the element and choose **Inspect**. In **Computed**, expand the property you care about, such as `bottom`, to see which declaration wins. In **Styles**, crossed-out rules have been overridden.
2. If Chrome shows a bundled stylesheet, press **⌘⇧F** in VS Code and search for the class name without the leading dot. Search for a custom property such as `--nav-clearance` to find both its definition and every place that uses it.
3. Check the relevant screen width and state. For the navbar, compare **799px** and **800px** before and after scrolling. The mobile bar stays fixed at the bottom. Desktop uses a sticky top bar that can switch to `nav.mini` when collapse is enabled with a fine pointer.
4. If the element is missing from **Elements**, check the JSX rendering condition. If an image has a box but no artwork, check its URL and response in **Network**. For the header logo, try reloading both `/` and `/leagues/` to catch relative path issues.

### Where to put a new rule

- For a single reusable component, follow the [Dropdown.jsx](../src/components/Dropdown.jsx) pattern. Keep the stylesheet in `src/styles/ComponentName.css` and import it from the component with `import "../styles/ComponentName.css"`. Scope selectors to that component.
- For a single page, use the page files above and import from its page entry. For shared rules, use the closest existing shared stylesheet. Check [global.css](../src/styles/global.css) and [main.jsx](../src/main.jsx) for import order before adding an override.
- When moving a stylesheet, update its import and this table. Check relative `url()`, `@import` and `@reference` paths, then run `npm run build` from `Code/`.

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
