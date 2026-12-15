# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

## Using Ludos

- **Leagues** lets you search a table and tap a team for its record, goals and next match. Use the star to save or remove it.
- **Cups** shows knockout brackets and individual rounds. **Stats** compares historical trophy counts.
- **My Clubs** brings your teams’ form and upcoming matches together. Tap a league to jump to your club’s standing. Your list stays in this browser.
- Open **Learn** for competition rules or the Ludos logo for **About**. **Settings** offers five themes, heading and body fonts, a start page and a choice of 5, 10, 15 or all rows in the scrollable standings.

## Running locally

With Node.js 22.16 or later, run `npm ci` and then `npm run dev`. Open the URL Vite prints. Use `npm test` to run the Chrome browser checks.

## How it works

React and Tailwind CSS power the interface, with Vite handling development and builds. ESPN supplies match data and crests. Weekly snapshots keep the last successful results available when feeds fail. Trophy counts are maintained separately with sources on the Stats page.
