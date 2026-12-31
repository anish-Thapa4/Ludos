# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

The site runs as a static React app. Committed football snapshots let you develop locally without an API key or a database. Live scores, crests and match details use ESPN. Historical honours have separate sources listed on Stats.

## New in 1.8.2

[Explore all 37 additions](CHANGELOG.md). On Home, use **Seven days → Add competition** to mix league and cup fixtures with followed clubs, then open a date in **Match planner → Matchday briefing**. Use **Edit Home** to change the order or review alerts. Other Clubs scrolls within its own card.

Compare club trajectories and records in **Leagues → League insights**. Try **Stats → Player → All competitions** to find comparable players. Review predictions under **My Clubs → Season predictions → Reports**, then compare your score picks with named scenarios in **Leagues → Simulate next round → Season**.

Organise stories under **Club Feed → Saved**. **Settings → Data** exports or restores selected local data. Keep downloaded files private. Browser alerts require Ludos to stay open. Calendar files are one-time exports.

## Previously in 1.8

| Where | What you can do |
| --- | --- |
| Home → **Match planner** | Browse all 20 competitions by local date. Tap the month on a phone to expand the week. Dots show the number of fixtures, up to three. Narrow the calendar by competition, club name or **My Clubs**. The arrows by the date skip empty days. Focus the calendar and use the arrow keys to move by day or week. |
| **Match planner** → **Hide scores** | Keep results hidden in the planner between visits. Tap a match to reveal just that score, then tap again for the match sheet. Other pages still show scores. |
| **Match planner** → **Starred** | Star matches even if you follow neither club. Check for clashes across competitions and download confirmed kickoffs together as an iCalendar file. An overlap assumes two hours unless the provider supplies an end time. |
| **Match planner** → **Share matchday** | Send a link for the local calendar day and selected competition. Your search, stars and clubs stay private. A recipient in a different time zone may see a different set of fixtures. |
| **Leagues** → **Insights** | Rewind the five domestic leagues to an earlier date. Compare home and away records over the last five, last ten or all games. Rank by points, points per match, goals scored, goals conceded or clean sheets. Expand any club to see which results counted. These calculations exclude official tie-breaks and point deductions. |
| **My Clubs** → **Season predictions** | See round progress and jump to the next unpicked game. Filter your history by competition and result, check recent form and best streak, edit or remove picks before kickoff, and share or export the filtered list as CSV. |
| **Club Feed** | Browse all stories without following a club, search headlines and categories, keep an unread queue, save stories for later and share individual links. Bookmarks preserve headlines and links when the edition changes. Articles open on ESPN. |
| Toolbar and **Settings** | Open global search from the magnifying glass on any screen. Choose **Match planner** as your start page under **General**. |

## Start developing

Use Node.js 22.16 or later and npm. Run these commands in the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Start with [App.jsx](src/App.jsx) for shared state or [PageView.jsx](src/app/PageView.jsx) to find the component for a screen. You can leave the snapshots alone for ordinary UI work.

## Check a change

For everyday changes, run `npm run check`. It runs ESLint and TypeScript without building the site or opening Chrome. npm may fetch the pinned compiler on first use. Open the folder containing `package.json` in VS Code with the Prettier extension installed to format JS, JSX, TypeScript and CSS on save.

Run `npm test` for fast tests including the planner, feed library, rankings and predictions. Run `npm run test:full` for the full snapshot, build, Node and browser suite. Google Chrome is required even for `npm run build` because it generates share images. Run `npm run budget` after a build to check bundle sizes.

For a one-off check on GitHub, choose **Actions → Full tests → Run workflow**. This also checks formatting and bundle sizes. It uses committed data and never deploys. See [GitHub Pages](docs/MAINTENANCE.md#github-pages) for automatic checks.

To inspect production links, subscriptions and offline behavior, run `npm run preview -- --base=/Ludos/` after building and open the printed address under `/Ludos/`. The contents of `dist/` are generated.

## Developer documentation

| If you need to… | Start here |
| --- | --- |
| Trace a score from ESPN to a match row | [Architecture](docs/ARCHITECTURE.md) |
| Change layout, type, motion or a theme | [Visual guide](docs/STYLING.md) |
| Edit a page, competition or saved setting | [Functional guide](docs/DEVELOPER_GUIDE.md) |
| Diagnose stale data, compare screenshots or deploy | [Maintenance](docs/MAINTENANCE.md) |

## Saved data and privacy

Clubs, reminders, predictions, learning progress, preferences, up to 50 starred fixtures, 50 bookmarked stories and 200 read links stay in this browser. Clearing site data removes them. Sharing club links or calendar subscriptions reveals that selection to the recipient. GoatCounter receives fixed event counts without page paths, search terms or club IDs. Do Not Track and Global Privacy Control disable counting. See [analytics.mjs](src/utils/analytics.mjs) for the allowed events.

## Using Ludos

<details>
<summary>Choosing teams, exploring competitions and configuring the dashboard</summary>

- On a first visit to **Home**, choose one or more clubs or tap **Just exploring**. You can always add teams from **My Clubs**, a table or a club profile. The star count in the navigation updates as you pick. Use **View** to open your calendar or **Undo** to restore a removed club.
- **Your matchday** features your primary club’s next kickoff, reminder, last result, league place and movement since your last visit. Without clubs, Home shows today’s matches or the next matchday, plus recent results. The league preview includes the top five and followed teams. Pick a season to revisit a final table or use the link below the preview to open the full league.
- **Stats** searches clubs and competitions together. Try `PSG` or `ucl Bayern`. Use the sliders beside the search field to narrow results by competition, followed clubs and minimum wins. Rank by all trophies, league titles, domestic cups, Champions League or Europa League. The minimum applies to the selected category. A dash means a count is unavailable. On phones, use **Browse clubs** to reopen the list after selecting a profile.
- **Leagues** shows the Premier League, Bundesliga, La Liga, Serie A and Ligue 1 as segments on desktop. The **Europe** dropdown opens the Champions League, Europa League and Conference League. Phones use one competition picker and tabs for the table, results and fixtures.
- **Season** switches between the current season and the previous five. The archive retains the eight groups used in European competitions before 2024–25. **Share** opens the device share sheet or copies a link to the selected competition and season.
- Expand a club to compare its record, points per match, win rate and last five results. Current tables also offer up to five upcoming fixtures, a trophy profile and the option to follow a club. **Show all clubs** expands a scrollable table for this view.
- **Cups** groups competitions by type with searchable choices. It holds European knockout brackets, domestic cups including the Coupe de France and Trophée des Champions, and individual rounds. Single-match cups open directly on the final. **Stats** compares historical trophy counts and shows upcoming fixtures and recent scores across competitions, plus a club Wikipedia link.
- **My Clubs** shows your clubs beside their shared schedule on desktop. On mobile, switch between **Clubs**, **Schedule** and **Compare**. Select **Details** for a club’s season, league records, cup ties, recent results and primary club controls. Select its next opponent to filter the schedule or its name to open the club profile. Use **Predict** to enter a score before kickoff. You can also pick scores in match details or under **Season predictions → This round**. Exact scores earn three points and correct outcomes earn one. Accuracy counts either as a hit. The streak counts consecutive hits starting with the latest result.
- **Share my clubs** creates a link containing your club IDs and primary club. Anyone with the link can see that selection. **Add** merges the list and keeps your current primary. **Replace** appears only if you already follow clubs. **Cancel** leaves your list alone. Unknown clubs are skipped.
- **Add to calendar** downloads upcoming fixtures for one club or the combined list. Each confirmed match appears once with a 15-minute alert. The sheet counts matches without a confirmed kickoff. A download is a snapshot. To receive schedule changes, select one club and choose **Subscribe**, or copy **Calendar URL** into your calendar app. Ludos rebuilds subscriptions with each deployment and the calendar app controls refresh timing.
- After you follow a club, supported browsers can offer **Install**. In iOS Safari, use **Share → Add to Home Screen**. Dismissing the suggestion saves your choice. The installed app opens in its own window. After an online visit, the app can reopen offline with saved tables and their update times. New builds offer **Refresh** when ready. Match reminders still require Ludos to be open.
- Open **Learn** to follow a match on the timeline, try the score calculator or check qualification places. In **Football handout → Positions & formations**, switch between four lineups and select a player to see their role with and without the ball. The handbook supports text resizing, definitions and short quizzes.
- The football logo opens **About**. Use **Home** in the navigation to return to your dashboard. **Settings** keeps Classic with System, Light and Dark appearance. Ludos uses solid reading surfaces and translucent floating controls. Increased contrast or reduced transparency makes those controls opaque. Choose purple, blue, green or monochrome and set headings and body text to Bricolage Grotesque, Instrument Sans or Source Serif 4. Gaegu headings and Gamja Flower body text are also available. Retired choices fall back to defaults.
- In **Settings → General → Club search**, choose **Popular first** for curated suggestions or **By league** to browse by competition. The preference applies to Home, My Clubs, club search and Stats shortcuts. Trophy rankings keep the selected sort order.
- Settings groups preferences in cards. Use the row menus to choose values and the switches to turn options on or off. **General** also controls the starting page and league, standings rows, density, form, place markers, auto-refresh, collapsing navigation and motion. Restoring defaults preserves clubs and reminders.
- **Matches** defaults to your browser’s clock format. You can also select a 12-hour or 24-hour clock. This panel controls kickoff alerts (5, 15, 30 or 60 minutes), desktop panel order via **Fixtures first** and how many matchdays appear (1, 3, 5 or 7). Results run backwards from the chosen day and fixtures run forwards. Keep Ludos open for alerts.
- **Cmd/Ctrl+K** opens search for clubs, players, competitions and fixtures. Choose a club on **Stats** to share its profile or save it directly.

</details>
Open **Head to head** in a match sheet to compare earlier results in the same competition. **Stats** shows the preview before kickoff and compares accuracy when both teams have recorded attempts. The **?** beside the tabs opens Positions & formations.

On phones, drag a match sheet up to expand it. Pull down from the top to dismiss it or use Back. Swipe match rows to change days and the rest of the league panel to change tabs. **Today** selects the nearest matchday. Arrow keys work with a focused match list. In the installed app, pull down at the top of the page to refresh.

**Simulate** saves outcomes by fixture on this device. Changing weeks keeps your picks. The five domestic leagues also show estimated match chances from a Poisson model. Run `node scripts/backtest.mjs` to compare it with prior-season outcome rates on the archives.

Open **About → Sources** for attribution. A standalone 404 page uses the Pages deployment root for recovery.
Open **Club Feed** from Home, About or My Clubs. Stories match the selected club by ESPN team tag or headline mention. The default combines all followed clubs. With no clubs selected, it shows the full edition.

Search Settings by label, explanatory text or choice across all four sections. Clear the search to return to the selected section. Domestic league weeks are estimates based on matches played and current fixtures. The snapshots do not carry official week numbers.
