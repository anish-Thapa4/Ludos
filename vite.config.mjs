// Serve the same hashed football catalog in development and production. Only local servers expose /api/update.
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import fs from "node:fs";
import { codes } from "./src/data/competitions.mjs";
import { summaryUrl } from "./src/data/provider.mjs";
import { refresh } from "./scripts/espn.mjs";
import { catalog } from "./scripts/catalog.mjs";
import { formaStyles } from "./scripts/forma.mjs";
const { directory, files } = catalog();
let serving = false;
function install(server) {
  if (server.transformIndexHtml)
    server.middlewares.use((req, res, next) => {
      if (/^\/[a-z0-9-]+-\d{4}-\d{2}\.html(?:\?|$)/.test(req.url))
        req.url = "/index.html";
      next();
    });
  server.middlewares.use("/api/summary", async (req, res) => {
    const match = /^\/([a-z._0-9]+)\/(\d+)$/.exec(req.url);
    if (!match || !codes.includes(match[1])) return res.writeHead(404).end();
    try {
      const response = await fetch(summaryUrl(match[1], match[2]), {
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) return res.writeHead(response.status).end();
      const { rosters, boxscore, keyEvents, gameInfo } = await response.json();
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ rosters, boxscore, keyEvents, gameInfo }));
    } catch {
      res.writeHead(503).end();
    }
  });
  server.middlewares.use("/api/update", async (req, res) => {
    const c = req.url.slice(1);
    if (!codes.includes(c)) return res.writeHead(404).end();
    try {
      res.end(JSON.stringify(await refresh(c)));
    } catch {
      res.writeHead(503).end();
    }
  });
}
export default defineConfig({
  base: "./",
  // Keep startup independent of individual /src/ requests in Chrome.
  experimental: { bundledDev: true },
  build: {
    modulePreload: {
      polyfill: false,
      resolveDependencies: (_, deps) => deps.filter((d) => !d.endsWith(".js")),
    },
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "shared",
              // Feature-only helpers stay with the pages that use them.
              test: /node_modules\/(react|react-dom|lucide-react|@anish-thapa4)|src\/(data|utils)\/(?!season\/|(records|learn|calendar|provider|matchDetails|rounds|feedLibrary|clubNews|clubOrigin|playerCountries|internationalProfiles|worldProfiles|playerAnalysis|playerFeeds|backup)\.)|src\/components\/(ClubCrest|SearchBox|Dropdown|Season|Tabs|FormGuide|Reminder|MatchStatus|MatchButton|Skeleton|UpdateStatus|ClubFeedLink)\.jsx/,
              minShareCount: 2,
            },
          ],
        },
      },
    },
  },
  plugins: [
    tailwind(),
    formaStyles(),
    {
      name: "football-data",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const file = files.get(req.url.slice(1));
          if (!file) return next();
          res.setHeader("Content-Type", "application/json");
          res.end(file);
        });
      },
      generateBundle() {
        for (const [fileName, source] of files)
          this.emitFile({ type: "asset", fileName, source });
      },
      resolveId(id) {
        if (
          [
            "virtual:archives",
            "virtual:snapshots",
            "virtual:snapshot-status",
          ].includes(id)
        )
          return "\0" + id;
      },
      load(id) {
        // The same status file is published for monitoring and embedded for offline use.
        if (id === "\0virtual:snapshot-status")
          return (
            "export default " +
            fs.readFileSync("public/snapshot-status.json", "utf8")
          );
        if (id === "\0virtual:archives") {
          const files = fs
            .readdirSync("public/archive", { recursive: true })
            .filter((name) => name.endsWith(".json"));
          return (
            "export default " +
            JSON.stringify(
              files.map((file) => file.slice(0, -5).replaceAll("\\", "/")),
            )
          );
        }
        if (id === "\0virtual:snapshots")
          return "export default " + JSON.stringify(directory);
      },
    },
    {
      name: "local-api",
      configResolved(config) {
        // Bundled dev transforms HTML without a request-specific server.
        serving = config.command === "serve";
      },
      transformIndexHtml(html) {
        html = html.replace(
          "</head>",
          '<link rel="preload" as="fetch" crossorigin href="./' +
            directory +
            '" /></head>',
        );
        if (!serving) return html;
        return html.replace('<base href="./"', '<base href="/"').replace(
          "</head>",
          `<script>
            window.addEventListener("error", event => {
              const script = event.target;
              if (!(script instanceof HTMLScriptElement) || script.type !== "module") return;
              const root = document.getElementById("root");
              if (root && !root.firstChild) root.textContent = "Could not load " + script.src;
            }, true);
          </script></head>`,
        );
      },
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
