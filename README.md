# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

The site runs as a static React app. Committed football snapshots let you develop locally without an API key or a database. Live scores, crests and match details use ESPN. Historical honours have separate sources listed on Stats.

## Start developing

Use Node.js 22.16 or later and npm. Run these commands in the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Start with [App.jsx](src/App.jsx) for shared state or [PageView.jsx](src/app/PageView.jsx) to find the component for a screen. You can leave the snapshots alone for ordinary UI work.

## Check a change

For everyday changes, run `npm run check`. It runs ESLint and TypeScript without building the site or opening Chrome. npm may fetch the pinned compiler on first use. Open the folder containing `package.json` in VS Code with the Prettier extension installed to format JS, JSX, TypeScript and CSS on save.

Run `npm test` for the two quick game detail and match state checks. Run `npm run test:full` when you want the full snapshot, build, Node and browser suite. Google Chrome is required even for `npm run build` because it generates share images. Run `npm run budget` after a build to check bundle sizes.

For a one-off check on GitHub, choose **Actions → Full tests → Run workflow**. This also checks formatting and bundle sizes. It uses committed data and never deploys. See [GitHub Pages](docs/MAINTENANCE.md#github-pages) for automatic checks.

To inspect production links, subscriptions and offline behavior, run `npm run preview -- --base=/Ludos/` after building and open the printed address under `/Ludos/`. The contents of `dist/` are generated.

## Developer documentation

| If you need to… | Start here |
| --- | --- |
| Trace a score from ESPN to a match row | [Architecture](docs/ARCHITECTURE.md) |
| Edit a page, theme, competition or saved setting | [Developer guide](docs/DEVELOPER_GUIDE.md) |
| Diagnose stale data, compare screenshots or deploy | [Maintenance](docs/MAINTENANCE.md) |
| Review refactor scope, measurements and limitations | [Refactor report](docs/REFACTOR_REPORT.md) |

## Saved data and privacy

Clubs, reminders, predictions, learning progress and preferences stay in this browser. Clearing site data removes them. Sharing club links or calendar subscriptions reveals that selection to the recipient. GoatCounter receives fixed event counts without page paths, search terms or club IDs. Do Not Track and Global Privacy Control disable counting. See [analytics.mjs](src/utils/analytics.mjs) for the allowed events.

## Using Ludos

<details>
<summary>Choosing teams, exploring competitions and configuring the dashboard</summary>

- On a first visit to **Home**, choose one or more clubs or tap **Just exploring**. You can always add teams from **My Clubs**, a table or a club profile. The star count in the navigation updates as you pick. Use **View** to open your calendar or **Undo** to restore a removed club.
- **Your matchday** features your primary club’s next kickoff, reminder, last result, league place and movement since your last visit. Without clubs, Home shows today’s matches or the next matchday, plus recent results. The league preview includes the top five and followed teams. Pick a season to revisit a final table or use the link below the preview to open the full league.
- **Stats** searches clubs and competitions together. Try `PSG` or `ucl Bayern`. Use the sliders beside the search field to narrow results by competition, followed clubs and minimum wins. Rank by all trophies, league titles, domestic cups, Champions League or Europa League. The minimum applies to the selected category. A dash means a count is unavailable. On phones, use **Browse clubs** to reopen the list after selecting a profile.
- **Leagues** shows the Premier League, Bundesliga, La Liga, Serie A and Ligue 1 as segments on desktop. The **Europe** dropdown opens the Champions League, Europa League and Conference League. Phones use one competition picker and tabs for the table, results and fixtures.
- **Season** switches between the current season and the previous five. The archive retains the eight groups used in European competitions before 2024–25. **Share** opens the device share sheet or copies a link to the selected competition and season.
- Expand a club to compare its record, points per match, win rate and last five results. Current tables also offer up to five upcoming fixtures, a trophy profile and the option to follow a club. **Show all clubs** expands a scrollable table for this view.
- **Cups** holds European knockout brackets, domestic cups including the Coupe de France and Trophée des Champions, and individual rounds. Single-match cups open directly on the final. **Stats** compares historical trophy counts and shows upcoming fixtures and recent scores across competitions, plus a club Wikipedia link.
- **My Clubs** combines results and fixtures across competitions. Choose **Make primary** to feature a club on Home. Tap a fixture to filter the calendar, a club’s name for its profile, or a league name to jump to the table. Cup links open the bracket. Club profiles and saved clubs show the next scheduled tie or the latest result for each cup in the current feed. The chevron beside the form dots expands that club’s record, next fixtures and recent results. Your list stays in this browser.
- **Share my clubs** creates a link containing your club IDs and primary club. Anyone with the link can see that selection. **Add** merges the list and keeps your current primary. **Replace** appears only if you already follow clubs. **Cancel** leaves your list alone. Unknown clubs are skipped.
- **Add to calendar** downloads upcoming fixtures for one club or the combined list. Each confirmed match appears once with a 15-minute alert. The sheet counts matches without a confirmed kickoff. A download is a snapshot. To receive schedule changes, select one club and choose **Subscribe**, or copy **Calendar URL** into your calendar app. Ludos rebuilds subscriptions with each deployment and the calendar app controls refresh timing.
- After you follow a club, supported browsers can offer **Install**. In iOS Safari, use **Share → Add to Home Screen**. Dismissing the suggestion saves your choice. The installed app opens in its own window. After an online visit, the app can reopen offline with saved tables and their update times. New builds offer **Refresh** when ready. Match reminders still require Ludos to be open.
- Open **Learn** to follow a match on the timeline, try the score calculator or check qualification places. In **Football handout → Positions & formations**, switch between four lineups and select a player to see their role with and without the ball. The handbook supports text resizing, definitions and short quizzes.
- The football logo opens **About**. Use **Home** in the navigation to return to your dashboard. **Settings** offers Classic, Frosted and Terrace. Choose purple, blue, green or monochrome and set headings and body text to Bricolage Grotesque, Instrument Sans or Source Serif 4. Gaegu headings and Gamja Flower body text are also available. Retired choices fall back to defaults.
- In **Settings → General → Club search**, choose **Popular first** for curated suggestions or **By league** to browse by competition. The preference applies to Home, My Clubs, club search and Stats shortcuts. Trophy rankings keep the selected sort order.
- **General** also controls the starting page and league, standings rows, density, form, place markers, auto-refresh, collapsing navigation and motion. Restoring defaults preserves clubs and reminders.
- **Matches** defaults to your browser’s clock format. You can also select a 12-hour or 24-hour clock. This panel controls kickoff alerts (5, 15, 30 or 60 minutes), desktop panel order and how many matchdays appear (1, 3, 5 or 7). Results run backwards from the chosen day and fixtures run forwards. Keep Ludos open for alerts.
- **Cmd/Ctrl+K** opens search for clubs, players, competitions and fixtures. Choose a club on **Stats** to share its profile or save it directly.

</details>
