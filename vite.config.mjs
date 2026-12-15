import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import fs from "node:fs";
import { codes, refresh } from "./scripts/refresh.mjs";
function install(server) {
  server.middlewares.use("/api/clubs", async (req, res) => {
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      if (!/^\["\d+"(,"\d+")*\]$/.test(body)) return res.writeHead(400).end();
      fs.writeFileSync("clubs.json", body);
    }
    res.end(
      fs.existsSync("clubs.json")
        ? fs.readFileSync("clubs.json")
        : '["132","360","244"]',
    );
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
const files = [
  "index.html",
  "package.json",
  "vite.config.mjs",
  ".github/workflows/pages.yml",
  ...["src", "scripts", "tests"].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .filter((file) => /\.(jsx?|mjs|css|json)$/.test(file))
      .map((file) => dir + "/" + file),
  ),
];
fs.writeFileSync(
  "public/source.json",
  JSON.stringify(
    Object.fromEntries(
      files
        .filter((f) => fs.existsSync(f))
        .map((f) => [f, fs.readFileSync(f, "utf8")]),
    ),
  ),
);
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
