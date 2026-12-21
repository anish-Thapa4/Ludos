import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import fs from "node:fs";
import { codes, refresh } from "./scripts/refresh.mjs";
import { pack } from "./src/data/pack.mjs";
function install(server) {
  if (server.transformIndexHtml)
    server.middlewares.use((req, res, next) => {
      if (/^\/[a-z0-9-]+-\d{4}-\d{2}\.html(?:\?|$)/.test(req.url))
        req.url = "/index.html";
      next();
    });
  server.middlewares.use("/api/update", async (req, res) => {
    const c = req.url.slice(1);
    if (!codes.includes(c)) return res.writeHead(404).end();
    try {
      res.end(JSON.stringify(await refresh(c, false, false)));
    } catch {
      res.writeHead(503).end();
    }
  });
}
export default defineConfig({
  base: "./",
  plugins: [
    tailwind(),
    {
      name: "football-data",
      resolveId(id) {
        if (["virtual:archives", "virtual:snapshots"].includes(id))
          return "\0" + id;
      },
      load(id) {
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
        if (id === "\0virtual:snapshots") {
          return (
            "export default " +
            JSON.stringify(
              codes.map((code) =>
                pack(
                  JSON.parse(fs.readFileSync("snapshots/" + code + ".json")),
                ),
              ),
            )
          );
        }
      },
    },
    {
      name: "local-api",
      transformIndexHtml(html, context) {
        return context.server
          ? html.replace('<base href="./"', '<base href="/"')
          : html;
      },
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
