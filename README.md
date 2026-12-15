# Ludos

Mobile-first football standings, fixtures, cup brackets and trophy counts. Requires Node.js 22.16 or later and npm.

## Run locally

From the Code directory, run `npm ci` on a fresh clone, then `npm run dev` (or `npm start`). Open the URL Vite prints. Save a component to see your changes. Press Control+C in that terminal to stop Vite before starting another copy.

- `npm test` builds the app and checks it in Chrome. It starts and closes its own test server.
- `npm run build` generates the static site in `dist/`. Use `npm run preview` to serve that build.
- `npm run refresh` updates cached data from ESPN. The local dev server stores tracked clubs in the ignored `clubs.json` file.

## Where to edit

| Change | File |
| --- | --- |
| Startup and shared state | `src/main.jsx`, `src/App.jsx` |
| A complete screen | `src/pages/Leagues.jsx`, `Cups.jsx`, `Learn.jsx`, `Stats.jsx` |
| Mobile table or tracked club cards | `src/components/StandingsRow.jsx`, `TrackedClub.jsx` |
| Knockout rounds and match cards | `src/components/Bracket.jsx`, `CupTie.jsx` |
| Colours, spacing, animations and breakpoints | `src/styles/global.css` |
| ESPN requests and response mapping | `src/data/feeds.js`, `src/data/normalize.mjs`, `scripts/refresh.mjs` |
| Browser tests | `tests/browser.mjs` |

## Styling and interaction

Use Tailwind utilities in JSX for local layouts. Shared classes use `@apply` in `src/styles/global.css`. The `@theme` block maps the light and dark palettes to utilities such as `bg-surface`, `text-ink` and `border-line`. The bundled fonts are Instrument Sans for body text and Bricolage Grotesque for headings.

Tracked league links call `showClubInLeague` in `Leagues.jsx`. The season breakdown and next match live in `src/components/StandingDetails.jsx`.

## Edit trophy counts

Search for the club name in [records.json](src/data/records.json). Keep the ESPN ID as a string. The Stats page uses it to match the club even if ESPN changes its display name.

```json
{
  "club": "Bayern Munich",
  "espnId": "132",
  "leagueTitles": 35,
  "domesticCups": 21,
  "championsLeague": 6,
  "europaLeague": 1
}
```

Use 0 for no wins and null for a competition outside the recorded coverage. Domestic cups count only the main national cup. European totals include the predecessor competitions. The trophy snapshot is dated 15 December 2026. Update the date and source links in `src/pages/Stats.jsx` when revising it.

## Live data

The JSON files in `snapshots/` are generated. Refreshing replaces them. Standings use ESPN's display values in the order rank, played, wins, draws, losses, goals for, goals against, goal difference and points. `src/components/ClubCrest.jsx` uses each team's ESPN image URL. Uncached badges require internet access.

## Publish on GitHub Pages

1. Create an empty GitHub repository and push this directory as its root on the main branch.
2. Under Settings → Pages, select **GitHub Actions** as the source.
3. Run **Deploy Ludos** from the Actions tab if the initial push happened before enabling Pages. The deployment shows the published URL.

The build uses relative paths for project sites. The workflow updates ESPN snapshots every Monday at 08:17 UTC, on pushes to main and on manual runs. Failed feeds retain the previous snapshot. The static site stores tracked clubs, theme and refreshed data in the current browser. Refresh requires ESPN to accept browser requests. No credentials are needed.
