import fs from "node:fs";
import { chromium } from "playwright";
import { cardPath, clubPath, competitionPath } from "../src/data/routes.mjs";
import {
  competitionNames,
  cups,
  leagues,
  seasonLabel,
} from "../src/data/competitions.mjs";
import { rank, points } from "../src/data/stats.mjs";

export function cardsFor(feeds, clubs, year, site) {
  const cards = new Map();
  const now = Date.now();
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

  function add(path, name, label, games) {
    const next = games.find(
      (g) =>
        !g.done &&
        !g.status &&
        !g.timeTBD &&
        g.state !== "live" &&
        Date.parse(g.date) > now,
    );
    const fixture = next
      ? next.teams.map((side) => side.name).join(" vs ")
      : "";
    const kickoff = next ? date.format(new Date(next.date)) + " UTC" : "";
    const image = cardPath(path);
    const url = new URL(path, site).href;
    cards.set(path, {
      image,
      name,
      label,
      fixture,
      kickoff,
      url,
      alt: [name, label, fixture, kickoff].filter(Boolean).join(" · "),
    });
  }
  for (const knockout of [false, true]) {
    for (const i of knockout ? cups : leagues) {
      const games = feeds[i].games.filter(
        (g) =>
          !knockout ||
          !["league-phase", "group-stage", "regular-season"].includes(g.round),
      );
      add(
        competitionPath(i, year, knockout),
        knockout && i === 20 ? "MLS Cup Playoffs" : competitionNames[i],
        seasonLabel(year, i) +
          (knockout ? " · Cup bracket" : " · League table"),
        games,
      );
    }
  }
  for (const team of clubs.values()) {
    const i = leagues.find((i) => feeds[i].table.some((t) => t.id === team.id));
    const row = feeds[i].table.find((t) => t.id === team.id);
    const games = feeds
      .flatMap((f) =>
        f.games.filter((g) => g.teams.some((t) => t.id === team.id)),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
    add(
      clubPath(team),
      team.id === "598" ? "Union Berlin" : team.name,
      competitionNames[i] + " · #" + rank(row) + " · " + points(row) + " pts",
      games,
    );
  }
  return cards;
}

// Chrome is already used by the verification job. Draw with local assets only.
export async function renderCards(cards) {
  console.time("Share cards");
  fs.mkdirSync("dist/cards", { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    const asset = (path) => fs.readFileSync("dist/" + path, "base64");
    const font = fs
      .readdirSync("dist/assets")
      .find((file) => file.startsWith("bricolage-grotesque-latin-wght-"));
    await page.evaluate(
      async ({ font, logo }) => {
        const face = new FontFace(
          "Bricolage",
          "url(data:font/woff2;base64," + font + ")",
          { weight: "200 800" },
        );
        document.fonts.add(await face.load());
        const ball = new Image();
        ball.src = "data:image/svg+xml;base64," + logo;
        await ball.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 630;
        const c = canvas.getContext("2d");
        const ink = "#1a1821",
          lilac = "#c5b5ff",
          white = "#fff";
        function text(s, x, y, size, max, color = white, weight = 700) {
          do {
            c.font = weight + " " + size-- + "px Bricolage";
          } while (c.measureText(s).width > max);
          c.fillStyle = color;
          c.fillText(s, x, y);
        }
        window.draw = ({ name, label, fixture, kickoff, url }) => {
          c.fillStyle = ink;
          c.fillRect(0, 0, 1200, 630);
          c.lineWidth = 2;
          c.strokeStyle = "#3e374e";
          for (let r = 176; r < 585; r += 55) {
            c.beginPath();
            c.arc(976, 297, r, 0, Math.PI * 2);
            c.stroke();
          }
          c.drawImage(ball, 64, 53, 67, 67);
          text("Ludos", 145, 108, 62, 280);
          text(label, 66, 231, 38, 735, lilac, 600);
          text(name, 62, 342, 104, 742);
          c.beginPath();
          c.arc(976, 297, 140, 0, Math.PI * 2);
          c.fillStyle = lilac;
          c.fill();
          const parts = name
            .split(/\s+/)
            .filter(
              (p) =>
                !["FC", "AC", "CF", "SC", "&", "de", "of", "the"].includes(p),
            );
          const initials =
            parts.length > 1
              ? parts
                  .slice(0, 3)
                  .map((p) => p[0])
                  .join("")
              : name.slice(0, 2);
          c.save();
          c.textAlign = "center";
          c.textBaseline = "middle";
          text(initials.toUpperCase(), 976, 298, 109, 216, ink, 800);
          c.restore();
          if (fixture) {
            text("NEXT  /  " + kickoff.toUpperCase(), 67, 428, 28, 735, lilac);
            text(fixture, 66, 486, 47, 745);
          }
          c.fillStyle = "#504860";
          c.fillRect(66, 532, 1068, 2);
          text(url, 66, 586, 28, 1068, "#e1dcef", 500);
          return canvas.toDataURL("image/png").split(",")[1];
        };
      },
      { font: asset("assets/" + font), logo: asset("football.svg") },
    );
    for (const card of cards.values()) {
      const data = await page.evaluate((card) => window.draw(card), card);
      fs.writeFileSync("dist/" + card.image, Buffer.from(data, "base64"));
    }
  } finally {
    await browser.close();
  }
  console.timeEnd("Share cards");
}
