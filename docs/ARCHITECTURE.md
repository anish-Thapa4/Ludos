# How Ludos works

Ludos has two entry points. The browser runs React from [main.jsx](../src/main.jsx). The production build runs Vite, [pages.mjs](../scripts/pages.mjs) and [worker.mjs](../scripts/worker.mjs) in that order. Both paths consume the same committed football data. The deployed site needs only static hosting.

## Repository map

| Location | Responsibility |
| --- | --- |
| [src/app](../src/app) and [App.jsx](../src/App.jsx) | Navigation, selected view, followed clubs, shared state and dialogs |
| [src/pages](../src/pages) | One lazy entry component per page. Subdirectories hold its views, helpers and styles |
| [src/components](../src/components) | Shared UI, including standings, match rows, club pickers and settings |
| [src/styles](../src/styles) | Theme tokens, shared UI rules, responsive overrides and motion |
| [src/data](../src/data) | Provider input, normalized records, configuration, routes and React data hooks |
| [src/utils](../src/utils) | Football calculations, browser integrations and preferences |
| [scripts](../scripts) and [vite.config.mjs](../vite.config.mjs) | Node updater, data catalog, static rendering, development API and size checks |
| [snapshots](../snapshots) and [public](../public) | Current seasons, packed archives, player lists, update status and static assets |
| [tests](../tests) | Node tests and Playwright journeys. Feature-specific browser steps live in `tests/browser/` |

## From a URL to a screen

1. Each generated page has a relative `<base>`. The entry module resolves it before History API navigation so data and asset URLs still point to the deployment root.
2. [routes.mjs](../src/data/routes.mjs) defines page numbers, paths and titles. [useRouter.js](../src/utils/useRouter.js) reads the URL and handles history. An explicit link wins over remembered choices. The primary club can supply a default league and cup.
3. [useNavigation.js](../src/app/useNavigation.js) coordinates the route, dialogs, scrolling and keyboard shortcuts. [useTrackedClubs.js](../src/app/useTrackedClubs.js) owns follow, unfollow, primary club and shared list actions.
4. `App` selects the feeds needed for the page and connects providers. [PageView.jsx](../src/app/PageView.jsx) passes the relevant data and callbacks to one page. [AppDialogs.jsx](../src/app/AppDialogs.jsx) handles overlays such as search, settings and match details.
5. Changing the displayed season affects the competition view. My Clubs, reminders and predictions still use current fixtures. On Home and My Clubs, `savedSchedules` loads the competitions for saved fixtures and picks even if neither side is followed or in a league table.

## From ESPN to a match row

`ESPN → normalize → validate → snapshots → catalog → browser cache → React`

**Fetch and normalize.** [espn.mjs](../scripts/espn.mjs) requests scoreboards for both calendar years of a season, plus standings for competitions with tables. The first year names the season. [normalize.mjs](../src/data/normalize.mjs) selects season events, translates statuses, orders fixtures by kickoff and derives form. Provider team IDs remain strings. Cancelled matches are removed. League tables retain group and qualification information.

**Check and store.** [update-snapshots.mjs](../scripts/update-snapshots.mjs) validates replacements against the existing seasons before writing. `snapshots/<code>.json` contains readable current data. `public/archive/<year>/<code>.json` is packed. [pack.mjs](../src/data/pack.mjs) stores repeated club names and crests once per competition and omits the table's derived next match. [Maintenance](MAINTENANCE.md) covers partial success and rollover.

**Build the catalog.** [catalog.mjs](../scripts/catalog.mjs) produces content-hashed JSON under `current/`. Each directory entry contains the table, up to six recent finals, unfinished games through two days after the next kickoff or update, known club IDs and the full file path. This lets Home show a preview without downloading twenty schedules. Vite exposes the directory path, archive inventory and update summary through `virtual:snapshots`, `virtual:archives` and `virtual:snapshot-status`.

**Load a competition.** [feeds.js](../src/data/feeds.js) loads the directory once, with a saved fallback, and shares pending schedule requests. [useCurrent.js](../src/data/useCurrent.js) prefers a valid saved schedule for the same season at least as new as the directory. The presence of `file` marks a preview that still needs its full schedule. A failed download can show an older same-season copy and keep `file` for retry. A late download cannot replace a live result that already cleared `file`.

**Render.** `prepareCompetition` applies display names and attaches each team's matches. [MatchList.jsx](../src/components/MatchList.jsx) groups matches into days. [MatchRow.jsx](../src/components/MatchRow.jsx) renders a fixture using [matchday.mjs](../src/utils/matchday.mjs) for time and score labels. [season.js](../src/data/season.js) loads historical selections separately, aborts superseded requests and only exposes a response for the selected path.

### Other data sources

- [players.mjs](../scripts/players.mjs) updates `public/players/<code>.json`. [Player calculations](../src/utils/players.mjs) combine available leaderboards. Coverage is limited to players in the provider lists. [MatchPage.jsx](../src/components/MatchPage.jsx) requests event details on demand.
- [records.json](../src/data/records.json) supplies historical honours separately from current results. The Stats page lists the sources.
- [stats.mjs](../src/data/stats.mjs) reads the nine saved columns in order — rank, played, wins, draws, losses, goals for, goals against, goal difference and points. [standings.mjs](../src/utils/season/standings.mjs) converts display values to numbers for projections.

## Live scores and offline state

[useRefresh.js](../src/utils/useRefresh.js) checks active feeds while the tab is visible. [live.js](../src/data/live.js) limits manual refresh to the selected competition, active fixtures and followed clubs, skipping feeds updated within the polling interval. Inactive selected feeds fetch full seasons. Production polling fetches active UTC dates and merges results into the full schedule by date and ordered team IDs. Cancellation keys also remove previous fixtures. A failed request retains the last scores. Development uses Vite's read-only `/api/update/<code>` endpoint. Production requests ESPN directly.

Two different browser stores are involved.

- [storage.js](../src/utils/storage.js) manages the `ludos` localStorage record. [migrate.mjs](../src/data/migrate.mjs) validates fields individually, including saved clubs, learning progress and feed caches. Legacy keys are removed only after a successful combined write. On quota failure, the app drops replaceable `snapshotN` entries and retries. Further writes may persist for the session only.
- [alerts.js](../public/alerts.js) handles notification clicks and the production offline cache. The build injects a shell version scoped to the deployment. The worker serves cached JSON while revalidating, excludes query strings from cache keys and bypasses external requests and calendar subscriptions. Reminders require an open tab.

## Static output

[pages.mjs](../scripts/pages.mjs) enumerates routes and writes HTML, legacy redirects, the sitemap, robots file and club calendars. [static-html.mjs](../scripts/static-html.mjs) renders metadata and fallback content. [cards.mjs](../scripts/cards.mjs) renders share previews with Chrome. My Clubs stays out of the sitemap and uses `noindex`. Finally the worker script versions the shell against the generated files. Hosting and review instructions are in [Maintenance](MAINTENANCE.md).

## Contextual pages and recovery

[Match planner](../src/pages/Planner.jsx) requests all current schedules through `useCurrent`. [Calendar helpers](../src/pages/planner/schedule.mjs) group kickoffs by local date. Day links carry the day and optional competition code. [Fixture stars](../src/components/useStars.jsx) use the existing `starredFixtures` record across Planner, Home and My Clubs. [Calendar export](../src/utils/calendar.mjs) accepts a preselected watchlist with `clubs = null` and links to the match when an event ID is available.

[Feed library](../src/utils/feedLibrary.mjs) validates the `feedLibrary` entry at read and write time. It keeps up to 50 ESPN story references with display metadata and the 200 most recent read URLs. No article bodies are cached.

[Sources](../src/pages/Sources.jsx) and [Feed](../src/pages/Feed.jsx) are lazy routes outside primary navigation. Feed is excluded from the sitemap. [headlines.mjs](../scripts/headlines.mjs) saves a limited set of ESPN stories and available team tags. [clubNews.mjs](../src/data/clubNews.mjs) matches those tags or whole names in headlines, filters unsafe URLs and future stories, and removes duplicates on device. Coverage is partial.

The build emits [a standalone 404](../scripts/not-found.html) with the deployment root as its recovery link. [Recovery.jsx](../src/Recovery.jsx) catches React errors. Before React mounts, [feeds.js](../src/data/feeds.js) exposes a reload action if neither a live nor cached directory is usable.

## 1.8.2 shared state and portable data

The browser key remains `ludos` with schema version 1. [useStored](../src/utils/useStored.js) subscribes to individual fields with React's external store API. [storage](../src/utils/storage.js) notifies local subscribers after writes and reloads migrated state on a storage event from another tab. Unchanged personal fields retain their identity. The record is last-writer-wins across tabs. Clear and import build one patch and require a durable write before reporting success.

| Field in the record | Structure and consumer |
| --- | --- |
| `dashboard` | Ordered, nonempty subset of `day`, `week`, `links`, defaulting to all three. The pre-release `pinned` item maps to `week`. Edit Home saves changes immediately. |
| `favouriteCompetitions` | Unique competition codes. Home requests those schedules alongside the tracked clubs. Seven days combines both sets by fixture key, using the preview league only when neither has a selection. |
| `preferences.contrast` | Boolean, initially false. The root data attribute drives the shared CSS. |
| `predictions[].confidence` | Optional 1, 2 or 3 for low, medium or high. Missing or invalid confidence leaves the original score unrated. |
| `sim.YEAR.CODE` | Existing event-to-outcome map. Event IDs fall back to date and team IDs. H, D and A represent a home win, draw or away win. |
| `scenarios.YEAR.CODE` | Up to five independent objects with a unique trimmed name of up to 32 characters and an outcomes map. Only known, eligible games contribute to the projection. |
| `feedLibrary.saved[].folder` | Optional trimmed collection name of up to 32 characters. The existing limits are 50 saved links and 200 unique read URLs. History resolves URLs against the current edition and bookmarks. |

[backup.mjs](../src/utils/backup.mjs) serialises a separate `ludos-1` JSON envelope with a creation timestamp and selected groups. The seven groups are settings, following, fixtures, predictions, simulations, news and learning. The device panel checks the 4 MiB file limit. Parsing compares the input with an allowlisted, normalised copy and rejects malformed sections before applying any change. Restoring a section replaces it. Omitted sections, analytics consent and schedule caches stay local. Files are plain JSON and can contain personal information.

## Calculation boundaries

- **Calendar** uses local dates advanced at noon across daylight saving changes. The tracker shows today and six more days or the seven preceding dates. Planner uses earliest finishing confirmed fixtures with the selected break, reserving an optional priority match first. When an end time is missing it assumes two hours. Turnarounds measure kickoff to kickoff. Recaps exclude shootout kicks.
- **League insights** uses scored regular-season results, one per ordered home and away pairing. Position curves include the full local match date. The top and bottom groups use the table at the cutoff. Form change subtracts the preceding five games' points from the latest five. Race starts with official points and assumes two games per opponent. Rivals can independently reach their ceilings and win ties, so bounds are conservative. These are sufficient thresholds, not official qualification rules.
- **Player analysis** joins valid published lists by athlete ID. Divide summed totals by summed appearances for rates. Club shares use only listed teammates. Similarity ranks Euclidean distance between goals and assists per appearance, requiring three appearances each. Missing lists reduce coverage. [playerFeeds](../src/data/playerFeeds.mjs) shares successful requests across search, profiles and lineups and releases failures for retry.
- **Reports** uses settled picks, grouped by local kickoff month or the selected dimension. Each club receives its own row for a shared game. Bias is predicted minus actual. The personal league table reruns the results-based ranking on matched samples.
- **Scenarios** project known, unlocked domestic fixtures onto the current standings. Outcome-only choices use 1–0, 0–0 or 0–1. Personal predictions retain exact scores. Points, goal difference, goals scored and original rank break ties in that order. Estimate filling uses the existing independent Poisson preview model with previous-season support, skips missing estimates and preserves manual choices.

## Navigation and sharing

Use `openMatchDialog` to hand a dialog's history entry to a lazy match sheet. The current match key is still `CODE:eventId`. On an archived league route the key `CODE:past-epochMillis-homeId-awayId` resolves only in the selected archive. Player pair links use `stats/?player=ID&against=ID&in=CODE`. The optional competition limits the pair. Planner shares day, competition and status. News channels accept a club ID or competition code. Reading history, saved collections and personal search terms stay out of these links.
