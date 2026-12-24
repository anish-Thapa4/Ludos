# Maintainability refactor

## Starting point

The review base is `d6eda6f` on `origin/main`. It includes the automated data update after local main. The working tree was clean. No refresh, archive rebuild or storage migration is needed to review this branch.

The 284 tracked files include 20 current competition snapshots, 99 packed archives and eight player feeds. React loads page chunks through Vite. A shared History API router and static generator address the same pages. The Pages workflow verifies the site, updates data on main, then deploys the tested artifact.

The main maintenance risks were concentrated in a few places.

- App coordinated browser events, sharing, club persistence, data selection, dialogs and seven routes in one 710-line function file.
- Learn mixed copy, exercises, search and progress. Stats combined ranking, filters and profiles. The global stylesheet included component rules, repeated breakpoints and theme overrides.
- Browser and Node code constructed provider URLs and determined season boundaries separately. Storage validation mixed user choices with disposable cache checks.
- Seven ESLint findings were suppressed. Four files were excluded from formatting and Git ignored the documentation directory.
