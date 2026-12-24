# Maintainability refactor

## Starting point

The review base is `d6eda6f` on `origin/main`. It includes the automated data update after local main. The working tree was clean. No refresh, archive rebuild or storage migration is needed to review this branch.

The 284 tracked files at the baseline included 20 current competition snapshots, 99 packed archives and eight player feeds. React loads page chunks through Vite. A shared History API router and static generator address the same pages. The Pages workflow verifies the site, updates data on main, then deploys the tested artifact.

The main maintenance risks were concentrated in a few places.

- App coordinated browser events, sharing, club persistence, data selection, dialogs and seven routes in a single 710-line file.
- Learn mixed copy, exercises, search and progress. Stats combined ranking, filters and profiles. The global stylesheet included component rules, repeated breakpoints and theme overrides.
- Browser and Node code constructed provider URLs and determined season boundaries separately. Storage validation mixed user choices with disposable cache checks.
- Seven ESLint findings were suppressed. Four files were excluded from formatting and Git ignored the documentation directory.

## What changed

| Area | Where to review |
| --- | --- |
| Application shell | [App.jsx](../src/App.jsx) chooses data and connects providers. [src/app](../src/app) separates page rendering, dialogs, navigation and followed club actions. |
| Page components | [Home](../src/pages/home) separates the league preview, general overview and personal matchday. [Learn](../src/pages/learn) separates lesson content, the reader and exercises. [Stats](../src/pages/stats) separates filters, ranking and honours. League standings, settings controls, player rows and match rows have focused components. |
| Football rules | [src/utils/season](../src/utils/season) separates numeric standings, season history, projections and predictions. [rounds.mjs](../src/utils/rounds.mjs) handles tournament conventions and bracket columns. |
| Styles | [global.css](../src/styles/global.css) establishes shared imports, layers and the card spacing override. Theme values, base rules, controls, tables, brackets, navigation, feedback and motion have separate owners. Page-specific styles stay with their lazy routes. Redundant spacing and navigation declarations were consolidated. |
| Data | [competitions.mjs](../src/data/competitions.mjs) groups codes with their labels. [provider.mjs](../src/data/provider.mjs) and [refreshPolicy.mjs](../src/data/refreshPolicy.mjs) centralize endpoints, season boundaries and timings. [live.js](../src/data/live.js) handles provider requests separately from the polling hook. |
| Saved state | [migrate.mjs](../src/data/migrate.mjs) validates preferences, favourites, activity and caches separately. Lesson progress validation is shared with Learn without loading reader content at startup. Schema version 1, existing IDs, keys and standings column order remain in place. |
| Generation and automation | [static-html.mjs](../scripts/static-html.mjs) separates rendering from route generation. Vite embeds the public status for the footer. [Pages](../.github/workflows/pages.yml) names the setup steps and clarifies verification, updates, deployment and incident recovery. Triggers and permissions are unchanged. |
| Quality checks | Removed obsolete suppression and ignore files, fixed the underlying findings and enabled undefined JSX checks. Split browser journeys under [tests/browser](../tests/browser), separated static site and match-state tests, and added provider, season boundary, bracket and visual checks. |

No dependencies were added. The lockfile, vendored Forma package, committed snapshots and public assets have no changes from the review base. The [developer guide](DEVELOPER_GUIDE.md) maps common edits to files. [Maintenance](MAINTENANCE.md) covers operational checks.

## Measurements

Counts cover the JavaScript, JSX and MJS files linted under `src/` and `scripts/` and CSS under `src/`. They include comments and blank lines, excluding trailing whitespace. Generated files, tests and data payloads are outside those totals. Complexity is the highest ESLint cyclomatic complexity reported for a single function in the indicated scope. The same settings were applied to each checkout.

| Measure | Before | After |
| --- | ---: | ---: |
| JavaScript and JSX files | 96 | 120 |
| JavaScript and JSX lines | 11,647 | 12,218 |
| JavaScript and JSX files over 250 lines | 10 | 3 |
| Longest JavaScript and JSX file | 710 | 257 |
| CSS files | 19 | 42 |
| CSS lines | 5,602 | 5,927 |
| CSS files over 250 lines | 9 | 3 |
| Longest stylesheet | 1,120 | 285 |
| `global.css` lines | 1,120 | 26 |
| Highest function complexity | 79 | 29 |
| Suppressed ESLint findings | 7 | 0 |
| Prettier file exclusions | 4 | 0 |

| Entry file | Lines before → after | Maximum complexity before → after |
| --- | ---: | ---: |
| `src/App.jsx` | 710 → 251 | 79 → 29 |
| `src/pages/Learn.jsx` | 666 → 246 | 21 → 10 |
| `src/pages/Stats.jsx` | 635 → 245 | 25 → 12 |
| `src/components/Players.jsx` | 350 → 253 | 38 → 28 |
| `scripts/pages.mjs` | 353 → 257 | 9 → 5 |
| `src/data/migrate.mjs` | 229 → 245 | 55 → 22 |

Formatting, descriptive names, comments and explicit component boundaries increased total source lines. The entry file figures exclude the extracted helpers. For example, the Home page fell from 322 to 118 lines, and its league preview now occupies 235 lines of its own. The largest remaining stylesheet is `interaction-motion.css`. Related transition and reduced-motion rules were kept together.

To inspect the remaining complex functions and largest files locally, run these commands from the project root.

```sh
node_modules/.bin/eslint src scripts --rule 'complexity: [warn, 20]'
find src scripts -type f \( -name '*.mjs' -o -name '*.js' -o -name '*.jsx' \) -exec wc -l {} + | sort -nr | head
find src -name '*.css' -exec wc -l {} + | sort -nr | head
```

## Verification

- Lint, formatting, data type checking, production builds and all seven route budgets passed. The baseline reported 14 snapshot and 28 other tests. The final run passed 16 snapshot and 30 other tests. Counts include test files registered as a single Node subtest.
- Replayed the 15 available raw competition inputs through both normalizers with time fixed. Outputs matched. Compared the registries, bracket groupings and a saved record containing all current schedules. Checked season stories for 204 table entries, stakes and fixture IDs for 2,148 games, and next-round projections for all eight table competitions. No differences were found in those comparisons.
- The build reported 309 sitemap entries. All 447 HTML files including redirects matched after removing generated asset hashes. All 166 club calendars matched after excluding build-time `DTSTAMP` values. The sitemap, robots file and all 21 files under `dist/current/` matched byte for byte.
- Captured 11 views in six layouts across Classic, Terrace and Frosted at 360 and 1440 pixels. A fractional width change in the desktop winner badge was corrected by rendering its label as one string. In the final comparison all 66 layout files matched, covering 17,364 visible element records.
- 44 of 66 screenshots were pixel-identical. Across all 66 images, 1,028 of 51,084,000 pixels differed, with at most 386 differences in one image. Repeating the unmodified build alone produced differences in 19 images, at most 421 pixels each. The captures use reduced motion and offline crest fallbacks. They do not establish pixel identity in every browser or during animation.
- The 54-view axe report was byte-identical. There was no horizontal overflow and no serious or critical finding. Six pre-existing moderate `landmark-unique` findings remain, one per layout on first-visit Home where two regions share the name *Matches*.
- The workflow YAML parsed and the notification script passed a syntax check. Provider errors and rollover were exercised with test inputs. No live refresh, remote workflow, push or deployment was performed.

### Initial route sizes

Values are gzipped bytes including shared imports, measured with [budget.mjs](../scripts/budget.mjs).

| Route | JS before | JS after | CSS before | CSS after |
| --- | ---: | ---: | ---: | ---: |
| Home | 116,604 | 116,287 | 23,471 | 23,465 |
| Leagues | 119,916 | 119,618 | 23,628 | 23,622 |
| Cups | 112,145 | 112,597 | 20,211 | 20,205 |
| Stats | 119,011 | 119,795 | 23,264 | 23,258 |
| My Clubs | 118,955 | 118,979 | 23,154 | 23,148 |
| Learn | 119,319 | 119,773 | 23,907 | 23,901 |
| About | 111,716 | 112,222 | 20,750 | 20,744 |

## Remaining review items

- Stats has 205 bytes of JS headroom and Learn has 99 bytes of CSS headroom. Check static imports before adding shared UI. The budgets remain unchanged.
- App and Players still contain the most branching. Revisit them if a new feature introduces another distinct responsibility. The snapshot and matchday integration tests remain longer than 250 lines because they share scenario setup.
- Review the duplicate Home region labels as a separate accessibility change. Check real crests, motion and device-specific installation or notification behavior on supported browsers.
- Review the branch against `d6eda6f` before merging. If main receives a newer automatic data commit, rerun checks against that data before release.
