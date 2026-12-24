# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

**1.4.1 · Your Season** shows what’s at stake before a match. Open **Your season** in My Clubs to see approximate positions, streaks, upcoming opponents and last season’s pace. Compare two clubs, share a comparison or simulate and share the next domestic league round. Star fixtures to download individual calendar events. Score predictions stay on this device and lock at kickoff. An exact score earns three points and a correct outcome earns one.

**1.4.2 · Your Players** adds goals and assists leaderboards to Stats and a Golden Boot race across five domestic leagues. Tap a name to share a player card or star up to 20 players for My Clubs. Season totals cover only competitions where the player appears in ESPN’s top 50 for goals or assists. Player stars stay on this device. Analytics records only the `player_starred` count, with no player names or IDs.

**1.4.3 · The Full Matchday** lets you open matches from Leagues or My Clubs for goals, cards, lineups and venues when available. Match details load on demand. Match sheets and club comparisons show head-to-head records for the named competition. Use Cmd/Ctrl+K to find clubs, players, competitions and upcoming fixtures. Share links use the current route, for example `/Ludos/my-clubs/?match=eng.1:401879301` and `/Ludos/stats/?player=212330`. Links depend on current feed coverage.

## Using Ludos

- On a first visit to **Home**, choose one or more clubs or tap **Just exploring**. You can always add teams from **My Clubs**, a table or a club profile. The star count in the navigation updates as you pick. Use **View** to open your calendar or **Undo** to restore a removed club.
- **Your matchday** features your primary club’s next kickoff, reminder, last result, league place and movement since your last visit. Without clubs, Home shows today’s matches or the next matchday, plus recent results. The league preview includes the top five and followed teams. Pick a season to revisit a final table or use the link below the preview to open the full league.
- **Stats** searches clubs and competitions together. Try `PSG` or `ucl Bayern`. Use the sliders beside the search field to narrow results by competition, followed clubs and minimum wins. Rank by all trophies, league titles, domestic cups, Champions League or Europa League. The minimum applies to the selected category. A dash means a count is unavailable. On phones, use **Browse clubs** to reopen the list after selecting a profile.
- **Leagues** shows the Premier League, Bundesliga, La Liga, Serie A and Ligue 1 as segments on desktop. The **Europe** dropdown opens the Champions League, Europa League and Conference League. Phones use one competition picker and tabs for the table, results and fixtures.
- **Season** switches between the current season and the previous five. The archive retains the eight groups used in European competitions before 2024–25. **Share** opens the device share sheet or copies a link to the selected competition and season.
- Expand a club to compare its record, points per match, win rate and last five results. Current tables also offer up to five upcoming fixtures, a trophy profile and the option to follow a club. **Show all clubs** expands a scrollable table for this view.
- **Cups** holds European knockout brackets, domestic cups including the Coupe de France and Trophée des Champions, and individual rounds. Single-match cups open directly on the final. **Stats** compares historical trophy counts and shows upcoming fixtures and recent scores across competitions, plus a club Wikipedia link.
- **My Clubs** combines results and fixtures across competitions. Choose **Make primary** to feature a club on Home. Tap a fixture to filter the calendar, a club’s name for its profile, or a league name to jump to the table. Cup links open the bracket. Club profiles and saved clubs show the next scheduled tie or the latest result for each cup in the current feed. The chevron beside the form dots expands that club’s record, next fixtures and recent results. Your list stays in this browser.
- **Share my clubs** creates a link containing your club IDs and primary club. Anyone with the link can see that selection. **Add** merges the list and keeps your current primary. **Replace** appears only if you already follow clubs. **Cancel** leaves your list alone. Unknown clubs are skipped.
- **Add to calendar** downloads upcoming fixtures for one club or the combined list. Each confirmed match appears once with a 15-minute alert. The sheet counts matches without a confirmed kickoff. A download is a snapshot. To receive schedule changes, select one club and choose **Subscribe**, or copy **Calendar URL** into your calendar app. Ludos rebuilds subscriptions every Monday and Friday and the calendar app controls refresh timing.
- After you follow a club, supported browsers can offer **Install**. In iOS Safari, use **Share → Add to Home Screen**. Dismissing the suggestion saves your choice. The installed app opens in its own window. After an online visit, the app can reopen offline with saved tables and their update times. New builds offer **Refresh** when ready. Match reminders still require Ludos to be open.
- Open **Learn** to follow a match on the timeline, try the score calculator or check qualification places. In **Football handout → Positions & formations**, switch between four lineups and select a player to see their role with and without the ball. The handbook supports text resizing, definitions and short quizzes.
- The football logo opens **About**. Use **Home** in the navigation to return to your dashboard. **Settings** offers Classic, Frosted and Terrace. Choose purple, blue, green or monochrome and set headings and body text to Bricolage Grotesque, Instrument Sans or Source Serif 4. Gaegu headings and Gamja Flower body text are also available. Retired choices fall back to defaults.
- In **Settings → General → Club search**, choose **Popular first** for curated suggestions or **By league** to browse by competition. The preference applies to Home, My Clubs, club search and Stats shortcuts. Trophy rankings keep the selected sort order.
- **General** also controls the starting page and league, standings rows, density, form, place markers, auto-refresh, collapsing navigation and motion. Restoring defaults preserves clubs and reminders.
- **Matches** defaults to your browser’s clock format. You can also select a 12-hour or 24-hour clock. This panel controls kickoff alerts (5, 15, 30 or 60 minutes), desktop panel order and how many matchdays appear (1, 3, 5 or 7). Results run backwards from the chosen day and fixtures run forwards. Keep Ludos open for alerts.
- **Cmd/Ctrl+K** takes you to a club’s current standing. Choose a club on **Stats** to share its profile or save it directly.

## Running locally

With Node.js 22.16 or later, run `npm ci` and then `npm run dev`. Open the URL Vite prints. Install Google Chrome for `npm run build` and `npm test`. The build uses Playwright and Chrome to render social previews with local fonts and the existing logo. For the service worker, subscription files and production routes, run `npm run build` followed by `npm run preview -- --base=/Ludos/`.

## How it works

React and Tailwind CSS power the interface, with Vite handling development and builds. ESPN supplies match data and crests. Monday and Friday builds validate ESPN data and retain the last valid snapshot for a competition if its feed fails. Trophy counts are maintained separately with sources on the Stats page.

The browser starts with a compact club directory, recent results and upcoming matches. Full schedules are separate versioned files. Ludos fetches the competitions needed for the current view and saves a local copy for return visits. Bricolage Grotesque and Instrument Sans are the default fonts. Other fonts, historical seasons and page styles load on demand.

### Live matches

Ludos keeps local kickoff times visible while scores are pending. LIVE includes the feed’s minute or half-time detail when available. FT can include extra time or penalties. With auto-refresh enabled, a visible tab refreshes relevant competitions from 15 minutes before kickoff through three hours afterwards, at most once per minute. Live and suspended matches keep polling up to six hours after kickoff. Suspended matches retain available scores. Returning to a tab checks stale feeds. Failures keep the last scores and increase the retry delay up to eight minutes. Manual refresh remains available. Development requests do not overwrite checked-in snapshots.

## Routing and discovery

React uses the History API for page changes and browser navigation. The address bar, document title and share target follow the selected view. Direct routes take priority over saved selections. Without a saved selection, Ludos uses the primary club’s competition and corresponding cup, or the Premier League and FA Cup. Page modules and historical seasons load on demand. Skeletons and navigation animations respect reduced motion. Examples include `about/`, `leagues/ligue-1/2025-26/`, `cups/coupe-de-france/2024-25/` and `stats/`. Legacy competition HTML links redirect to the equivalent directory.

The route definitions in `src/data/routes.mjs` are shared by the client and the build. Each directory has an index file and a relative base for static hosting. Club profiles link to the current tables and include recent and upcoming matches. The private My Clubs page is marked noindex and stays out of the sitemap. See Google’s guidance on [crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) and [descriptive titles](https://developers.google.com/search/docs/appearance/title-link).

## Data and static pages

- Run `npm run refresh` for the current ESPN snapshots. The season year is the starting year, with July as the rollover month. Keep the competition indexes in `src/data/competitions.mjs` stable to preserve local preferences.
- Run `npm run archive` to fetch missing seasons. Existing archive files stay unchanged unless you pass `-- --rebuild`. Results use both calendar years and the relevant season’s standings. Cancelled matches are excluded. ESPN has no 2021 Emirates Cup edition. [The Ligue 1 decision](https://ligue1.com/fr/articles/l1_article_5189-discipline-toutes-les-decisions-l1-270526) and [FC Nantes’ final table](https://www.fcnantes.com/articles/20252026/classement.php) document the 2025–26 Nantes–Toulouse correction.
- Run `npm run budget` after building to check the 120,000-byte JavaScript and 24,000-byte CSS gzip limits for each initial route, including shared chunks. Historical files under `public/archive` are only requested when selected. Saved clubs and notifications always use current-season data.
- `npm run build` writes static HTML pages with unique titles, descriptions, social tags, canonical links, standings or results, and an XML sitemap, 1200×630 previews for Home, current competitions and club profiles, and a robots.txt file. On a project subpath, crawler rules are controlled at the domain root. Use `npm run preview` to check the production output. Serve the contents of `dist/` over HTTP. The workflow uses the repository owner and name to set the public GitHub Pages URL. Set `SITE_URL` before building for another domain or subpath. The default is `https://anish-thapa4.github.io/Ludos/`.
- The generated pages follow [Google’s JavaScript guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) and [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). After deployment, Search Console can measure clicks and impressions for individual competition pages.

The build generates `calendars/<slug>-<id>.ics` for each trackable club. UTC events use a two-hour duration when the feed has no end time. The UID uses the competition, season start date, round and ordered team IDs to survive kickoff changes. The single `alerts.js` worker handles notification clicks, caches versioned app files and revalidates saved competition data. Cross-origin requests and calendar subscriptions bypass its cache.

## Forma integration

Ludos uses the React package from [Forma](https://github.com/anish-thapa4/Forma). Its versioned archive in `vendor/` supplies the compiled stylesheet, font assets and appearance settings. The CSS layer in `src/styles/global.css` places Forma after the reset and before Ludos overrides. Forma supplies the navigation, segmented controls, dropdowns, search, dialogs, toggles, actions, badges, loading and empty states, notices and footer. The Learn handbook uses Forma 0.2.0’s ArticleHeader, ReadingToolbar, TableOfContents, ChapterPager, InlineTerm, TimelineScrubber and Quiz. The dropdown adapter maps labels to stable club and competition IDs. The shared Accordion uses the same opening and closing timings as league rows and respects reduced motion.

To update Forma, run `npm pack` in the versioned Forma checkout. Copy the new archive to `vendor/`, install it via `npm install ./vendor/<archive>.tgz` and commit the archive with the dependency files. The production build includes the styles locally.

## Saved data and privacy

GoatCounter receives event counts for first visits, first stars, a return between days two and seven, eligible shares, club imports, calendar exports, installs, simulator use (`simulator_use`), fixture stars, first predictions and comparison views. Ludos sends no pageviews, club details, query strings or user identifiers to analytics. It uses no analytics cookies. Do Not Track and Global Privacy Control disable the tracker. Shared links and subscriptions disclose the selected clubs to their recipients. Clearing site data removes saved preferences, cached schedules and local counting flags.

Preferences, tracked clubs, the primary club, reminders, onboarding and cached scores stay in the browser. The versioned `ludos` record accepts earlier saves, including separate keys. Invalid fields fall back to defaults without clearing the rest of the record. Competition IDs, page IDs and the order of stored standings columns must stay stable. Run `npm run typecheck` to check the data modules with the pinned TypeScript compiler via npm.

## Release checks

Pushes, pull requests, scheduled runs and manual runs test the committed snapshots first. Main-branch builds then refresh and validate data, test the resulting site, commit valid snapshots and deploy that exact build. Failed feeds preserve saved data and raise a GitHub incident. Only a successful main build can upload and deploy the tested artifact. With Chrome installed, run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` and `npm run budget`. The test script builds the site and checks season records, routes, sharing, live scores, saved data, keyboard navigation and accessibility. Keep the existing ESLint per-file counts in eslint-suppressions.json shrinking with `npm run lint -- --prune-suppressions` after fixes. Remove legacy .prettierignore entries as those files are formatted. Do not regenerate a larger baseline.

### Accessibility checks

Use Tab and Shift+Tab to move between controls, Enter or Space to activate a team, and Escape to close a sheet. Arrow keys move through club suggestions. Standings and trophy rankings expose table headers and cells. The Chrome tests check keyboard focus, reflow, and axe findings on nine views across Classic, Frosted and Terrace in both colour modes. CI retains the report and screenshots from `test-results/`. Any critical or serious axe finding stops verification.
