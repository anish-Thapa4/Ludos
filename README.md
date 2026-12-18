# Ludos

Ludos is a mobile-first football dashboard for league standings, fixtures, results, cup brackets and club honours.

## Using Ludos

- **Leagues** shows a segmented league selector at 800 pixels and wider, with a compact dropdown on smaller screens. Tap a team to see its record, up to five upcoming fixtures and its last five scores in that competition. Use the star to save or remove it.
- **Cups** shows knockout brackets and individual rounds. **Stats** compares historical trophy counts and shows upcoming fixtures and recent scores across competitions, plus a club Wikipedia link.
- **My Clubs** brings your teams’ form, past games and upcoming matches together. Tap a league to jump to your club’s standing. Your list stays in this browser.
- Open **Learn** for competition rules or the Ludos logo for **About**. **Settings** offers five themes, heading and body fonts, a start page and a choice of 5, 10, 15 or all rows in the scrollable standings.

## Running locally

With Node.js 22.16 or later, run `npm ci` and then `npm run dev`. Open the URL Vite prints. Use `npm test` to run the Chrome browser checks.

## How it works

React and Tailwind CSS power the interface, with Vite handling development and builds. ESPN supplies match data and crests. Weekly snapshots keep the last successful results available when feeds fail. Trophy counts are maintained separately with sources on the Stats page.


## Forma integration

Ludos uses the React package from [Forma](https://github.com/anish-thapa4/Forma). Its versioned archive in `vendor/` supplies the compiled stylesheet, font assets and appearance settings. The CSS layer in `src/styles/global.css` places Forma after the reset and before Ludos overrides. Forma supplies the navigation, segmented controls, dropdowns, search, dialogs, toggles, actions and footer. The dropdown adapter maps labels to stable club and competition IDs. The shared Accordion uses the same opening and closing timings as league rows and respects reduced motion.

To update Forma, run `npm pack` in the versioned Forma checkout. Copy the new archive to `vendor/`, install it via `npm install ./vendor/<archive>.tgz` and commit the archive with the dependency files. The production build includes the styles locally.
