// Version the offline shell after Vite and static HTML generation have finished.
import fs from "node:fs";
import { createHash } from "node:crypto";

const worker = fs.readFileSync("public/alerts.js", "utf8");
const shell = [
  "",
  "football.svg",
  "manifest.webmanifest",
  ...fs.readdirSync("dist").filter((f) => /^icon-.*\.png$/.test(f)),
  ...fs.readdirSync("dist/assets").map((f) => "assets/" + f),
  ...fs
    .readdirSync("dist/current")
    .filter((f) => f.startsWith("directory-"))
    .map((f) => "current/" + f),
];
const hash = createHash("sha256").update(worker);
for (const path of shell)
  hash.update(path).update(fs.readFileSync("dist/" + (path || "index.html")));
const version = hash.digest("hex").slice(0, 16);
fs.writeFileSync(
  "dist/alerts.js",
  worker.replace(
    "const build = null;",
    "const build = " + JSON.stringify({ version, shell }) + ";",
  ),
);
