# Visual changes

[Component map](DEVELOPER_GUIDE.md) · [Theme and layout](#change-a-theme-or-layout) · [Compare builds](MAINTENANCE.md#compare-two-builds)

## Find the CSS for a UI element

**Start with what you see on screen.** Shared and component styles live in [src/styles](../src/styles). Page-specific styles live beside their views in [src/pages](../src/pages). A component can also set spacing, alignment or color directly through Tailwind classes in its JSX.

### Shared UI and components

| What you want to change | Open first | Also check |
| --- | --- | --- |
| Football logo, Ludos name and About link | [navigation.css](../src/styles/navigation.css) for image size and header spacing | [dashboard-details.css](../src/styles/dashboard-details.css) for `.brand-home` and hover rotation. [Navigation.jsx](../src/components/Navigation.jsx) loads [football.svg](../public/football.svg). |
| Navbar position and mobile bottom spacing | [navigation.css](../src/styles/navigation.css) for `--nav-bottom` and `--nav-clearance` | [controls.css](../src/styles/controls.css) for sticky positioning. [useNavigation.js](../src/app/useNavigation.js) controls collapse on scroll. |
| Nav buttons, badges and icon animations | [navigation-icons.css](../src/styles/navigation-icons.css) | [feedback.css](../src/styles/feedback.css) for the desktop compact bar |
| Footer and footer links | [LudosFooter.css](../src/styles/LudosFooter.css) | [LudosFooter.jsx](../src/components/LudosFooter.jsx) for link labels and update text |
| Buttons, cards, pills and tabs | [controls.css](../src/styles/controls.css) | [forma.css](../src/styles/forma.css) for Forma overrides and [responsive.css](../src/styles/responsive.css) for sizing |
| Settings, dropdowns and picker sheets | [SettingsPanel.css](../src/styles/SettingsPanel.css) and [Dropdown.css](../src/styles/Dropdown.css) | [pickers.css](../src/styles/pickers.css) for sheet positioning |
| Club selection and onboarding | [ClubPicker.css](../src/styles/ClubPicker.css) | [feedback.css](../src/styles/feedback.css) for search results and confirmations |
| Page headings, update status and share controls | [dashboard.css](../src/styles/dashboard.css) | [dashboard-details.css](../src/styles/dashboard-details.css) for dates and day strips |
| Club badges and loading placeholders | [feedback.css](../src/styles/feedback.css) for `.crest-loading` | [dashboard-details.css](../src/styles/dashboard-details.css) for `.crest-fallback` and [ClubCrest.jsx](../src/components/ClubCrest.jsx) for failed images |
| Table rows, form and expanded standings | [standings.css](../src/styles/standings.css) | [StandingDetails.css](../src/styles/StandingDetails.css) for row columns and details |
| Scores, fixtures and match cards | [matches.css](../src/styles/matches.css) | [match-panels.css](../src/styles/match-panels.css) for club games and accordions |
| Cup brackets and club trophies | [brackets.css](../src/styles/brackets.css) | [clubs.css](../src/styles/clubs.css) for club competitions |
| Player list and totals | [Players.css](../src/styles/Players.css) | [Players.jsx](../src/components/Players.jsx) |
| Toasts, reminders and Back to top | [feedback.css](../src/styles/feedback.css) for `.club-toast` and overlap rules | [matches.css](../src/styles/matches.css) for `.alert-notice` and [forma.css](../src/styles/forma.css) for `.top` |
| Typography, colors and theme variants | [base.css](../src/styles/base.css) and [tokens.css](../src/styles/tokens.css) | [glass.css](../src/styles/glass.css) |
| Transitions and reduced motion | [glide.css](../src/styles/glide.css) and [motion.css](../src/styles/motion.css) | [interaction-motion.css](../src/styles/interaction-motion.css) |

### Page-specific styles

| Page | Files |
| --- | --- |
| Home | [home/matchday.css](../src/pages/home/matchday.css) and [home/preview.css](../src/pages/home/preview.css) |
| Match planner and Club Feed | [planner/layout.css](../src/pages/planner/layout.css) and [feed.css](../src/pages/feed.css) |
| League insights and prediction history | [LeagueInsights.css](../src/styles/LeagueInsights.css) and [PickInsights.css](../src/styles/PickInsights.css) |
| Leagues | [leagues/layout.css](../src/pages/leagues/layout.css), [leagues/fixtures.css](../src/pages/leagues/fixtures.css) and [leagues/simulator.css](../src/pages/leagues/simulator.css) |
| My Clubs | [my-clubs/layout.css](../src/pages/my-clubs/layout.css) and [my-clubs/fixtures.css](../src/pages/my-clubs/fixtures.css) |
| Stats | [stats/profile.css](../src/pages/stats/profile.css), [stats/rankings.css](../src/pages/stats/rankings.css) and [stats/leaderboard.css](../src/pages/stats/leaderboard.css) |
| Learn | [learn/reader.css](../src/pages/learn/reader.css), [learn/exercises.css](../src/pages/learn/exercises.css) and [learn/responsive.css](../src/pages/learn/responsive.css) |
| Cups and About | [cups.css](../src/pages/cups.css) and [about.css](../src/pages/about.css) |

### Trace a style in Chrome and VS Code

1. Right-click the element and choose **Inspect**. In **Computed**, expand the property you care about, such as `bottom`, to see which declaration wins. In **Styles**, crossed-out rules have been overridden.
2. If Chrome shows a bundled stylesheet, press **⌘⇧F** in VS Code and search for the class name without the leading dot. Search for a custom property such as `--nav-clearance` to find both its definition and every place that uses it.
3. Check the relevant screen width and state. For the navbar, compare **799px** and **800px** before and after scrolling. The mobile bar stays fixed at the bottom. Desktop uses a sticky top bar that can switch to `nav.mini` when collapse is enabled with a fine pointer.
4. If the element is missing from **Elements**, check the JSX rendering condition. If an image has a box but no artwork, check its URL and response in **Network**. For the header logo, try reloading both `/` and `/leagues/` to catch relative path issues.

### Where to put a new rule

- For a single reusable component, follow the [Dropdown.jsx](../src/components/Dropdown.jsx) pattern. Keep the stylesheet in `src/styles/ComponentName.css` and import it from the component with `import "../styles/ComponentName.css"`. Scope selectors to that component.
- For a single page, use the page files above and import from its page entry. For shared rules, use the closest existing shared stylesheet. Check [global.css](../src/styles/global.css) and [main.jsx](../src/main.jsx) for import order before adding an override.
- When moving a stylesheet, update its import and this table. Check relative `url()`, `@import` and `@reference` paths, then run `npm run build` from `Code/`.

## Change a theme or layout

- Begin with [tokens.css](../src/styles/tokens.css) for surfaces, text, borders and shadows. Check light, dark and system mode. Classic is the sole design. Shared chrome uses [glass.css](../src/styles/glass.css) through global.css. The [Forma adapter](../scripts/forma.mjs) omits the original Frosted backgrounds.
- [global.css](../src/styles/global.css) sets the order of Tailwind, fonts and shared rules. [main.jsx](../src/main.jsx) imports Forma, motion, dashboard, navigation icon and feedback styles in sequence. Preserve the layer order when moving a selector. The reset runs before Forma and Ludos overrides.
- Import page styles from the lazy page entry. Keep selectors scoped to the owning view since loaded CSS can remain active after navigation. For Tailwind `@apply` in a separate sheet, follow the `@reference` in [profile.css](../src/pages/stats/profile.css). It provides the theme without emitting global styles twice.
- Check [responsive.css](../src/styles/responsive.css), the page's own media queries and the `800px` navigation breakpoint. Test both sides of a breakpoint, long team names, dense mode, keyboard focus and reduced motion. Transition rules live in `styles/motion.css` and `styles/interaction-motion.css`.
- Accents and fonts use [appearance.js](../src/utils/appearance.js). Update [fonts.js](../src/utils/fonts.js) for optional faces. [usePreferences.js](../src/utils/usePreferences.js) applies root attributes and Forma settings. Keep the saved choices valid when renaming a label.

Forma is installed from a versioned archive in `vendor/`. [forma.mjs](../scripts/forma.mjs) separates reader styles from shared controls. For an intentional upgrade, run `npm pack` in the matching Forma checkout, copy its archive into `vendor/` and install it with `npm install ./vendor/<archive>.tgz`. Review the lockfile, styles and route sizes with the archive.

## Styling components

[global.css](../src/styles/global.css) sets the Tailwind layer order. [tokens.css](../src/styles/tokens.css) defines spacing, font weights, colors and type sizes for all pages. Use `text-fine`, `text-caption`, `text-label` and `text-body` for the common 11–14px sizes. Colors such as `bg-surface`, `bg-canvas`, `text-muted` and `border-line` follow the current palette.

Put reusable selectors in `@layer components`. Compose them with `@apply` and keep custom rules for things like pitch markings, keyframes and responsive grids. A stylesheet loaded directly by a React component needs a relative `@reference` to global.css. Styles imported by global.css already have the theme. Utilities on JSX elements override component styles, so set each dimension in one place.
