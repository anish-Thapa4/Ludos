import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import fs from "node:fs";
import { codes, refresh } from "./scripts/refresh.mjs";
function install(server) {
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
  plugins: [
    tailwind(),
    {
      name: "local-api",
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
