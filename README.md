# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

## Using Ludos

- **Home** previews scrollable standings, results and fixtures. Pick a league and season to revisit a final table and its results. The logo returns home and the About link below it opens the story behind Ludos.
- **Stats** filters by club name, league, saved clubs, trophy type and minimum wins. Counts use the four categories listed on Stats.

- **Leagues** shows the Premier League, Bundesliga, La Liga, Serie A and Ligue 1 as segments on desktop. The **Europe** dropdown opens the Champions League, Europa League and Conference League. Phones use one competition picker and tabs for the table, results and fixtures.
- **Season** switches between the current season and the previous five. The archive retains the eight groups used in European competitions before 2024–25. **Share** opens the device share sheet or copies a link to the selected competition and season.
- Expand a club to compare its record, points per match, win rate and last five results. Current tables also offer up to five upcoming fixtures, a trophy profile and the option to follow a club. **Show all clubs** expands a scrollable table for this view.
- **Cups** holds European knockout brackets, domestic cups including the Coupe de France and Trophée des Champions, and individual rounds. Single-match cups open directly on the final. **Stats** compares historical trophy counts and shows upcoming fixtures and recent scores across competitions, plus a club Wikipedia link.
- **My Clubs** brings your teams’ form, past games and upcoming matches together. Tap a league to jump to your club’s standing. Your list stays in this browser.
- Open **Learn** for competition rules or the Ludos logo for **About**. **Settings** offers Classic, Frosted and Terrace. Choose purple, blue, green or monochrome and set headings and body text to Bricolage Grotesque, Instrument Sans or Source Serif 4. Retired choices fall back to defaults.
- **General** controls the starting page and league, standings rows, density, form, place markers, auto-refresh, collapsing navigation and motion. Restoring defaults preserves clubs and reminders.
- **Matches** controls the clock, kickoff alerts (5, 15, 30 or 60 minutes), desktop panel order and how many matchdays appear (1, 3, 5 or 7). Results run backwards from the chosen day and fixtures run forwards. Keep Ludos open for alerts.
- **Cmd/Ctrl+K** takes you to a club’s current standing. Choose a club on **Stats** to share its profile or save it directly.

## Running locally

With Node.js 22.16 or later, run `npm ci` and then `npm run dev`. Open the URL Vite prints. Use `npm test` to run the Chrome browser checks.

## How it works

React and Tailwind CSS power the interface, with Vite handling development and builds. ESPN supplies match data and crests. Daily builds retain the last successful snapshot if an ESPN feed fails. Trophy counts are maintained separately with sources on the Stats page.


## Routing and discovery

React uses the History API for page changes and browser navigation. The address bar, document title and share target follow the selected view. Direct routes take priority over stored preferences, which apply when opening the site root. Examples include `about/`, `leagues/ligue-1/2025-26/`, `cups/coupe-de-france/2024-25/` and `stats/`. Legacy competition HTML links redirect to the equivalent directory.

The route definitions in `src/data/routes.mjs` are shared by the client and the build. Each directory has an index file and a relative base for static hosting. Club profiles link to the current tables and include recent and upcoming matches. The private My Clubs page is marked noindex and stays out of the sitemap. See Google’s guidance on [crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) and [descriptive titles](https://developers.google.com/search/docs/appearance/title-link).

## Data and static pages

- Run `npm run refresh` for the current ESPN snapshots. The season year is the starting year, with July as the rollover month. Keep the competition indexes in `src/data/competitions.mjs` stable to preserve local preferences.
- Run `npm run archive` to fetch missing seasons. Existing archive files stay unchanged unless you pass `-- --rebuild`. Results use both calendar years and the relevant season’s standings. Cancelled matches are excluded. ESPN has no 2021 Emirates Cup edition. [The Ligue 1 decision](https://ligue1.com/fr/articles/l1_article_5189-discipline-toutes-les-decisions-l1-270526) and [FC Nantes’ final table](https://www.fcnantes.com/articles/20252026/classement.php) document the 2025–26 Nantes–Toulouse correction.
- Vite packages the current feeds with one copy of each club’s identity per competition. Historical files under `public/archive` are only requested when selected. Saved clubs and notifications always use current data.
- `npm run build` writes static HTML pages with unique titles, descriptions, social tags, canonical links, standings or results, and an XML sitemap. Use `npm run preview` to check the production output. Serve the contents of `dist/` over HTTP. GitHub Pages supplies the public base URL through the workflow. Set `SITE_URL` before building for another domain or subpath. The default is `https://anish-thapa4.github.io/Ludos/`.
- The generated pages follow [Google’s JavaScript guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) and [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). After deployment, Search Console can measure clicks and impressions for individual competition pages.

## Forma integration

Ludos uses the React package from [Forma](https://github.com/anish-thapa4/Forma). Its versioned archive in `vendor/` supplies the compiled stylesheet, font assets and appearance settings. The CSS layer in `src/styles/global.css` places Forma after the reset and before Ludos overrides. Forma supplies the navigation, segmented controls, dropdowns, search, dialogs, toggles, actions, badges, loading and empty states, notices and footer. The dropdown adapter maps labels to stable club and competition IDs. The shared Accordion uses the same opening and closing timings as league rows and respects reduced motion.

To update Forma, run `npm pack` in the versioned Forma checkout. Copy the new archive to `vendor/`, install it via `npm install ./vendor/<archive>.tgz` and commit the archive with the dependency files. The production build includes the styles locally.
