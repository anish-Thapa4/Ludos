// Render the static fallback before React mounts. Paths are relative to the
// deployed site root, even on a season page several directories deep.
import { pages, clubPath } from "../src/data/routes.mjs";
import { scored } from "../src/utils/matchday.mjs";
import * as standing from "../src/data/stats.mjs";
export const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const link = (file, text) =>
  '<a href="./' + file + '">' + escape(text) + "</a>";

export function renderPage({
  template,
  site,
  file,
  url,
  card,
  title,
  description,
  content,
  hidden,
}) {
  const image = new URL(card?.image ?? "ludos-preview.png", site);
  const alt =
    card?.alt ??
    "Ludos — Your matchday. Football tables, fixtures and results.";
  const meta = `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="robots" content="${hidden ? "noindex" : "index"},follow">
<link rel="canonical" data-root="${escape(site.href)}" href="${url}">
<meta property="og:site_name" content="Ludos">
<meta property="og:type" content="website">
<meta property="og:image" content="${escape(image.href)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">`;
  const base = "../".repeat(file.split("/").filter(Boolean).length) || "./";
  return template
    .replace('<base href="./"', '<base href="' + base + '"')
    .replace(/<title>.*?<\/title>/, () => meta)
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root"><main class="static-page">' +
        content +
        "<nav>" +
        pages.map(([name, url]) => link(url, name)).join(" · ") +
        "</nav></main></div>",
    );
}

export function standings(table, clubs) {
  return Object.entries(Object.groupBy(table, (t) => t.group || "Standings"))
    .map(
      ([name, teams]) =>
        "<h2>" +
        escape(name) +
        "</h2><table><thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>" +
        teams
          .map(
            (t) =>
              "<tr>" +
              [
                standing.rank(t),
                t.name,
                standing.played(t),
                standing.goalDifference(t),
                standing.points(t),
              ]
                .map(
                  (v, i) =>
                    "<td>" +
                    (i === 1 && clubs.has(t.id)
                      ? link(clubPath(clubs.get(t.id)), v)
                      : escape(v)) +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table>",
    )
    .join("");
}
export function matches(games) {
  return games
    .map(
      (g) =>
        "<p>" +
        escape(
          g.date.slice(0, 10) +
            " · " +
            (g.done
              ? "FT"
              : g.state === "live"
                ? "LIVE " + (g.detail || "")
                : g.status ||
                  (g.timeTBD ? "TBD" : g.date.slice(11, 16) + " UTC")),
        ) +
        " · " +
        escape(
          g.teams
            .map((t) => t.name + (scored(g) ? " " + t.score : ""))
            .join(" – "),
        ) +
        "</p>",
    )
    .join("");
}
