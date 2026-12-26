// Keep the last good snapshot for each league when ESPN is unavailable.
import fs from "node:fs/promises";
import { format } from "prettier";
import { codes, domestic, european } from "../src/data/competitions.mjs";
const file = new URL("../src/pages/home/news.json", import.meta.url);
const news = JSON.parse(await fs.readFile(file, "utf8"));
for (const index of [...domestic, ...european]) {
  const code = codes[index];
  try {
    const response = await fetch(
      "https://site.api.espn.com/apis/site/v2/sports/soccer/" +
        code +
        "/news?limit=50",
      { signal: AbortSignal.timeout(12000) },
    );
    if (!response.ok) throw Error(String(response.status));
    const { articles } = await response.json();
    const rows = [];
    for (const { type, headline, published, links, categories } of articles) {
      const url = links?.web?.href;
      if (
        !headline ||
        !Number.isFinite(Date.parse(published)) ||
        !/^https:\/\/www\.espn\.com\/soccer\/story\//.test(url) ||
        type === "Media" ||
        /live updates|live blog/i.test(headline)
      )
        continue;
      const category =
        /injur|hamstring|concussion|\bACL\b|fracture|knee surgery/i.test(
          headline,
        )
          ? "Injuries"
          : /transfer|signs?\b|coach|manager|sack|suspend|squad|contract|returns?\b/i.test(
                headline,
              )
            ? "Team news"
            : "News";
      if (rows.filter((row) => row.category === category).length < 2)
        rows.push({
          category,
          headline,
          published,
          url,
          teamIds: (categories ?? [])
            .map((c) => c.team?.id)
            .filter(Boolean)
            .map(String),
        });
    }
    if (rows.length) news[code] = rows;
    console.log(code, rows.length);
  } catch (error) {
    console.warn(code, error.cause?.message ?? error.message);
  }
}
await fs.writeFile(
  file,
  await format(JSON.stringify(news), { parser: "json" }),
);
