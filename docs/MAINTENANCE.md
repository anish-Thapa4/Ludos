# Maintenance and release checks

## Diagnose a problem

Reproduce the URL, season, saved choices, viewport and browser clock first. Compare a fresh browser profile with the affected one. Keep the original profile intact. Clearing site data removes followed clubs, predictions and reminders along with the cache.

| Symptom | First checks |
| --- | --- |
| Empty dashboard | In Network, inspect `current/directory-*.json` and the matching full file. Check the deployment base, whether the response is JSON and whether the directory has one entry per competition. Restart Vite after changing snapshot files. |
| A result looks stale | Compare the feed's `updated` timestamp with `public/snapshot-status.json`. Check the visible tab, auto-refresh, kickoff window and last provider response. Manual refresh retries all competitions. |
| One archive fails | Check `public/archive/<year>/<code>.json` and `yearsFor` in [season.js](../src/data/season.js). An absent file hides that year. Use the archive retry control after a failed request. |
| Player statistics or match details missing | Inspect `players/<code>.json` and the ESPN summary request separately. Verify event ID and leaderboard coverage. A match can exist before the provider supplies its lineup. |
| Preference disappears | Inspect the `ludos` record in Application → Local Storage. Check the validator in [migrate.mjs](../src/data/migrate.mjs), storage quota and blocked writes. Use `node --test tests/storage.mjs` after a build to exercise recovery. |
| Wrong styles after navigation | Inspect the root theme attributes, loaded lazy styles and winning CSS rule. Compare a direct load with a visit from another page. Check the production worker's version and use the app's Refresh prompt. |
| Build cannot launch a browser | Install Google Chrome and check that Playwright can use the `chrome` channel. CI uses `npx playwright install --with-deps chrome` on Linux. |
| A route exceeds its budget | Run `npm run budget` after building. Trace static imports in `dist/.vite/manifest.json`. Check for page-only code moving into a shared chunk. Limits include shared modules and are 120,000 JS bytes and 24,000 CSS bytes per initial route, gzipped. |

## Configuration

| Setting | Source and current behavior |
| --- | --- |
| API roots, queries and season boundary | [provider.mjs](../src/data/provider.mjs) uses July 1 in local time. The hosted runner uses UTC. |
| Competition registry and season range | [competitions.mjs](../src/data/competitions.mjs) offers the current year and up to five prior seasons. |
| Polling | [refreshPolicy.mjs](../src/data/refreshPolicy.mjs) sets one minute between successful polls, three simultaneous competition jobs and exponential retry delays up to eight minutes. |
| Active matches | [matchday.mjs](../src/utils/matchday.mjs) uses the policy's 15 minutes before kickoff, three hours after for scheduled matches and six hours for live or suspended matches. |
| Timeouts | The same policy sets directory, schedule and live requests to 12, 15 and 30 seconds. The Node updater makes up to three 15-second attempts with one- and two-second waits. |
| UI defaults | [usePreferences.js](../src/utils/usePreferences.js) sets the starting page, clock, matchday count, reminders, appearance and auto-refresh. |
| Hosting | `SITE_URL` controls absolute links in [pages.mjs](../scripts/pages.mjs). The default is `https://anish-thapa4.github.io/Ludos/`. Vite uses relative assets. |

## Update football data

Ordinary development and builds read committed inputs. Run a refresh only for an intentional data update. Start from a clean working tree so you can isolate every change.

```sh
npm run test:snapshots
npm run refresh
git status --short
git diff --stat -- snapshots public/archive public/players public/snapshot-status.json
```

Read `test-results/snapshot-update.json` even if the command exits with an error. A partial refresh can write successful feeds before returning a nonzero exit code. The public status exposes the last attempt and last complete success. The detailed report identifies each failure. After reviewing the diff, run the [full checks](../README.md#check-a-change).

- **Same season.** [snapshot-io.mjs](../scripts/snapshot-io.mjs) checks game IDs, dates, teams, final scores and the nine standings values. A replacement must retain completed results, at least 90% of fixtures and the table size or more. Invalid competitions keep the previous file.
- **Rollover.** [update-snapshots.mjs](../scripts/update-snapshots.mjs) requires a single valid baseline year. It validates existing archives and stages missing completed seasons before advancing the current year. A competition failure blocks the whole rollover and skips player updates. Each file is replaced by atomic rename. An interrupted series of writes can still leave files from different years. Restore a consistent reviewed set from one known-good revision before retrying.
- **Players.** After competition writes, each leaderboard refreshes independently. Failed player requests retain the previous file and flag a partial run. Only full success advances `lastSuccessfulUpdate`.
- **Archive repair.** `npm run archive` fills missing historical files. `ESPN_CACHE` can point to captured inputs named `<code>-<year>` and `<code>-<year>-s` for standings. `-- --rebuild` rewrites existing archives. `-- --current` writes current files individually and bypasses rollover staging. Use `npm run refresh` for normal season changes.
- **Historical exceptions.** The 2021 Emirates Cup edition is absent. Keep the 2025–26 Nantes–Toulouse correction in [normalize.mjs](../src/data/normalize.mjs) scoped to that archive. See the [league decision](https://ligue1.com/fr/articles/l1_article_5189-discipline-toutes-les-decisions-l1-270526) and [Nantes final table](https://www.fcnantes.com/articles/20252026/classement.php).

## Compare two builds

Keep the same snapshots, Chrome version, fonts, OS and timezone. Build the earlier revision in a separate directory and build the candidate in this checkout. Run the candidate's capture script against both outputs.

```sh
LUDOS_REPORTS=test-results/before npm run test:visual -- /path/to/earlier/dist
LUDOS_REPORTS=test-results/after npm run test:visual
diff -qr test-results/before test-results/after
```

Each of 11 views produces a PNG and a JSON file at six combinations of design, color mode and width. The script freezes the clock at the English league update, disables motion and blocks external HTTPS requests so crest fallbacks are repeatable. It captures visible element tags, bounds, typography, colors and corner radii. A differing PNG may have identical geometry. Inspect the corresponding JSON and screenshots before deciding whether the change is significant. The script captures results and leaves comparison to the reviewer.

Run `npm run test:full` separately for keyboard navigation, storage, live states, offline behavior, reflow and axe. The accessibility suite writes `axe.json` and selected screenshots. Horizontal overflow and serious or critical violations fail verification. Review lower-impact findings too. Manually check motion, live crests and any new states outside the captured views.

## GitHub Pages

[Deploy Ludos](../.github/workflows/pages.yml) runs for pull requests, pushes to main, manual dispatches and a fixed Tuesday/Saturday 04:59 UTC schedule. That is Monday/Friday 23:59 at UTC−5. The cron does not adjust for daylight saving time.

Pull requests and manual runs on other branches use the read-only **verify** job. It runs `npm run check` (ESLint and TypeScript) without Chrome.

Pushes and manual deployments on main use committed football data. Only the scheduled run contacts ESPN or commits changes.

1. **update** runs `npm run check` once, runs the snapshot tests, builds once and checks the generated site with `tests/static-site.mjs`. Chrome generates share images. On schedule, the bot first refreshes feeds with `--allow-partial` and caches completed lineups. After validation it commits only snapshots, archives, match data, players and status. A concurrent push can reject its normal push. Leave the changes for the next scheduled refresh if the push is rejected.
2. **deploy** publishes that same `dist/` artifact. A failed deployment leaves the previous site available.
3. **notify** runs only on schedule. It opens or updates *Ludos snapshot automation needs attention* on failures or partial updates and closes it after recovery. A red notify job can follow a successful deployment. Check the individual job results before assuming the site is stale.

For a transient provider outage, check `snapshot-update-reports`, verify the feed has recovered and check the next scheduled refresh. A manual deployment uses the last committed data. Confirm the deployed sitemap, one direct season link and a club calendar.

## Run the full checks on demand

Choose **Actions → Full tests → Run workflow** and select the branch. [Full tests](../.github/workflows/full-tests.yml) runs code checks, formatting, `npm run test:full` and bundle budgets using committed snapshots. It has read-only repository access and no deployment job. Download `verification-reports` for browser results. Both workflows retain their reports for 30 days.

## Reading GoatCounter events

Use the Events section of the [Ludos dashboard](https://ludos.goatcounter.com/) and select a date range. Counts measure actions, so one visitor can register multiple events. The app sends no account, club, player, fixture or search values.

| Question | Events to compare |
| --- | --- |
| Which sections get used? | `visit` counts app loads. `view_home`, `view_my_clubs`, `view_leagues`, `view_cups`, `view_stats`, `view_learn` and `view_about` count initial section views and section changes. |
| What do people do in My Clubs? | `club_added`, `club_removed`, `primary_changed`, `club_details`, `schedule_filtered`, `past_games` and `compare_view`. |
| What gets opened during a match? | `match_open` includes individual knockout legs. `lineups_open` counts selections even if the provider has no roster. `timeline_open` counts expansions. |
| Do people plan ahead? | `reminder_set`, `reminder_removed`, `calendar_open`, `calendar_export`, `prediction_started` (includes edits) and `prediction_made` (first save). |
| What else gets used? | `player_board`, `archive_selected` and `share_tap-*` by share type. Share taps do not confirm delivery. |

Do Not Track, Global Privacy Control and blocked analytics scripts can reduce totals. See [analytics.mjs](../src/utils/analytics.mjs) for the complete allowlist.

## Styling components

[global.css](../src/styles/global.css) sets the Tailwind layer order. [tokens.css](../src/styles/tokens.css) defines spacing, font weights, colors and type sizes for all pages. Use `text-fine`, `text-caption`, `text-label` and `text-body` for the common 11–14px sizes. Colors such as `bg-surface`, `bg-canvas`, `text-muted` and `border-line` follow the current palette.

Put reusable selectors in `@layer components`. Compose them with `@apply` and keep custom rules for things like pitch markings, keyframes and responsive grids. A stylesheet loaded directly by a React component needs a relative `@reference` to global.css. Styles imported by global.css already have the theme. Utilities on JSX elements override component styles, so set each dimension in one place.

### Lineup managers

The lineup view loads `public/managers/<season start year>.json` on demand. Each ESPN club ID maps to a list of inclusive UTC date ranges in the form `[start, end, name]`. A manager supplied by the match provider takes priority. Gaps leave the manager line blank.

The 2021–25 archives use the [Transfermarkt games dataset](https://www.kaggle.com/datasets/davidcariboo/player-scores). Club IDs were matched using repeated home and away appearances on the same dates with matching scores. Manager ranges span the first and last matching fixtures under each name. The 2026–27 baseline uses the personnel and managerial changes tables from the English Wikipedia season pages for the Premier League, Bundesliga, La Liga, Serie A and Ligue 1, reviewed through 26 December 2026.

On scheduled Pages runs, `node scripts/managers.mjs` checks those season pages after Chrome is installed. The script extends a matching name across gaps of up to seven days. A newly observed name starts on the observation date. Check aliases when clubs are promoted or renamed. For a missed change, edit the affected ranges using the confirmed appointment and departure dates. The records describe club appointments and may miss temporary matchday stand-ins.
