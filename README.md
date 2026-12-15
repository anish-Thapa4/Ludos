# Ludos

Mobile-first football standings, fixtures, cup brackets and trophy counts. Requires Node.js 22.16 or later and npm.

## Local preview

Run `npm ci` and `npm run dev`, then open the localhost link. The development server stores tracked clubs in the ignored clubs.json file. Run `npm test` with the dev server on port 5173 and Chrome installed to check the layouts.

## Publish on GitHub Pages

1. Create an empty GitHub repository and push this directory as its root on the main branch.
2. Under Settings → Pages, select **GitHub Actions** as the source.
3. Run **Deploy Ludos** from the Actions tab if the initial push happened before enabling Pages. The deployment shows the published URL.

The build uses relative paths for project sites. The workflow updates ESPN snapshots every Monday at 08:17 UTC, on pushes to main and on manual runs. Failed feeds retain the previous snapshot. The static site stores tracked clubs, theme and refreshed data in the current browser. Refresh requires ESPN to accept browser requests. No credentials are needed.

## Data

Run `npm run refresh` to update the local snapshot files and `npm run build` to produce dist. Trophy records are a separate 15 December 2026 snapshot. The four columns in records.json are national championships, principal domestic cups, European Cups and UEFA Cups. Null indicates an uncovered domestic cup. Sources are linked on Stats. Club badges are provided by ESPN and belong to their respective owners.
