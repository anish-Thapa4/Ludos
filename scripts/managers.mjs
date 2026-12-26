// Extend only the dates we can verify. Never backdate a new appointment.
import fs from "node:fs";
import { chromium } from "playwright";
import { atomicJSON } from "./snapshot-io.mjs";

const leagues = {
  "eng.1": "Premier_League",
  "ger.1": "Bundesliga",
  "esp.1": "La_Liga",
  "ita.1": "Serie_A",
  "fra.1": "Ligue_1",
};
const aliases = {
  Bournemouth: "AFC Bournemouth",
  "Union Berlin": "1. FC Union Berlin",
  "Hamburger SV": "Hamburg SV",
  "1. FC Köln": "FC Cologne",
  "Mainz 05": "Mainz",
  "SC Paderborn": "SC Paderborn 07",
  "Athletic Bilbao": "Athletic Club",
  "Deportivo A Coruña": "Deportivo",
  "Inter Milan": "Internazionale",
  Roma: "AS Roma",
  Auxerre: "AJ Auxerre",
  "Le Havre": "Le Havre AC",
  Monaco: "AS Monaco",
  Rennes: "Stade Rennais",
};
const today = new Date().toISOString().slice(0, 10);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) => route.abort());
  for (const [code, league] of Object.entries(leagues)) {
    try {
      const { year, table } = JSON.parse(
        fs.readFileSync("snapshots/" + code + ".json"),
      );
      if (today < year + "-07-01" || today > year + 1 + "-06-30") continue;
      const url =
        "https://en.wikipedia.org/wiki/" +
        year +
        "%E2%80%93" +
        String(year + 1).slice(-2) +
        "_" +
        league;
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Ludos/1.0 (https://github.com/Anish-Thapa4/Ludos)",
        },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw Error(response.status);
      // Parse inert HTML without navigating or executing third-party code.
      const rows = await page.evaluate(
        (html) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          for (const el of doc.querySelectorAll("sup,.sortkey")) el.remove();
          for (const table of doc.querySelectorAll("table.wikitable")) {
            const cells = Array.from(table.rows, (r) =>
              Array.from(r.cells, (c) =>
                c.textContent.trim().replace(/\s+/g, " "),
              ),
            );
            const index = cells[0]?.indexOf("Manager");
            if (index > 0 && cells[0][0] === "Team")
              return cells.slice(1).map((row) => [row[0], row[index]]);
          }
          return [];
        },
        await response.text(),
      );
      const file = "public/managers/" + year + ".json";
      const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
      let count = 0,
        matched = 0;
      for (const [team, name] of rows) {
        const club = table.find((t) => t.name === (aliases[team] ?? team));
        if (
          !club ||
          !name ||
          name.length > 70 ||
          /vacant|unknown|^TBD$/i.test(name) ||
          !name.includes(" ")
        )
          continue;
        matched++;
        const history = (data[club.id] ??= []);
        const last = history.at(-1);
        if (last?.[1] >= today) continue;
        if (
          last?.[2] === name &&
          Date.parse(today) - Date.parse(last[1]) <= 7 * 86400000
        )
          last[1] = today;
        else history.push([today, today, name]);
        count++;
      }
      if (count) atomicJSON(file, data);
      console.log(code, matched, "matched,", count, "manager records updated");
    } catch (error) {
      console.warn(code, error.message);
    }
  }
} finally {
  await browser.close();
}
