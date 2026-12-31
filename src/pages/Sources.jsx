import { Badge } from "@anish-thapa4/forma";
import "./reading.css";
const espn = "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/";
const sources = [
  [
    "World Cup 2026",
    "ESPN supplies finals and qualifying fixtures, match reports and player IDs. For rounds without published standings, Ludos calculates tables from results using points, goal difference and goals scored. Official tie-breaks and sanctions can change the order. Lineups and player totals reflect available match sheets.",
    [
      ["World Cup", "https://www.espn.com/soccer/league/_/name/fifa.world"],
      [
        "Qualifiers",
        "https://www.espn.com/soccer/league/_/name/fifa.worldq.uefa",
      ],
    ],
  ],
  [
    "International football",
    "UEFA supplies national team names, fixtures, results, match events, lineups and official group rankings. Ludos estimates formations from starting positions and links player records by matching names and birth dates. ESPN club rosters supply player citizenship where available. International pages show dated snapshots. Unresolved EURO qualifying places follow UEFA’s draw.",
    [
      [
        "UEFA Nations League",
        "https://www.uefa.com/uefanationsleague/fixtures-results/2027/",
      ],
      [
        "Country flags · flag-icons (MIT)",
        "https://github.com/lipis/flag-icons",
      ],
      ["EURO 2024", "https://www.uefa.com/euro2024/"],
      ["European Qualifiers", "https://www.uefa.com/euro2028/draws/"],
    ],
  ],
  [
    "Scores and standings",
    "ESPN supplies league tables, fixtures, results and live scores. Ludos keeps dated snapshots and season archives. A retained snapshot can lag behind live play. League weeks are estimates from games played and today’s fixtures.",
    [
      ["Scoreboard", espn + "scoreboard"],
      [
        "Standings",
        "https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings",
      ],
    ],
  ],
  [
    "Players and matches",
    "ESPN statistics supply player leaders. Event summaries provide lineups, match statistics and incidents when available. Completed lineups may be cached.",
    [
      ["Player statistics", espn + "statistics"],
      ["Match summaries", espn + "summary?event=401879301"],
    ],
  ],
  [
    "Headlines",
    "Scheduled updates collect ESPN soccer headlines and links by competition. Publication dates belong to the original stories.",
    [["News", espn + "news?limit=50"]],
  ],
  [
    "Managers",
    "Historical records use the Transfermarkt games dataset. Recent appointments come from Wikipedia league season tables. A manager named in a match report takes precedence.",
    [
      [
        "Games dataset",
        "https://www.kaggle.com/datasets/davidcariboo/player-scores",
      ],
      [
        "Season tables",
        "https://en.wikipedia.org/wiki/2026%E2%80%9327_Premier_League",
      ],
    ],
  ],
  [
    "Trophies and learning",
    "Ludos maintains a separate honours dataset from Wikipedia competition lists, the French Football Federation and RSSSF. Stats links to the individual records. Learn links to the Laws of the Game.",
    [
      ["Stats", "./stats/"],
      [
        "FFF",
        "https://www.fff.fr/448-les-clubs-les-plus-titres-en-coupe-de-france.html",
      ],
      ["RSSSF", "https://rsssf.org/tablesf/franchamp.html"],
      ["IFAB", "https://www.theifab.com/laws/latest/"],
    ],
  ],
  [
    "Artwork and type",
    "ESPN hosts club crests. Initials replace missing images. Ludos bundles its football mark, Forma controls, Lucide icons and Fontsource fonts locally.",
    [
      ["Example crest", "https://a.espncdn.com/i/teamlogos/soccer/500/359.png"],
      ["Football mark", "./football.svg"],
      ["Lucide", "https://lucide.dev/"],
      ["Fontsource", "https://fontsource.org/"],
    ],
  ],
  [
    "Privacy",
    "Club choices and settings stay in this browser. GoatCounter records predefined usage events when tracking is allowed.",
    [
      ["GoatCounter", "https://www.goatcounter.com/"],
      ["About", "./about/"],
    ],
  ],
];
export default function Sources() {
  return (
    <article className="reading">
      <header>
        <Badge>Ludos</Badge>
        <h1>Sources</h1>
        <p>
          Where the numbers, stories and artwork come from. API links use the
          Premier League as an example.
        </p>
      </header>
      {sources.map(([title, copy, links]) => (
        <section key={title} className="card">
          <h2>{title}</h2>
          <p>{copy}</p>
          <div>
            {links.map(([label, url]) => (
              <a key={url} href={url}>
                {label}
              </a>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
