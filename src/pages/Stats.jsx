import { Action as FormaAction } from "@anish-thapa4/forma";
import { Accordion } from "@anish-thapa4/forma";
import { ClubMatches } from "../components/ClubMatches.jsx";
import { LeagueFilter } from "../components/LeagueFilter.jsx";
import { revealOnEntry } from "../utils/motion.js";
import { useRemembered } from "../utils/useRemembered.js";
import trophyRecords from "../data/records.json";
import {
  competitionNames,
  formatPosition,
  matchesSearch,
  scrollToTop,
} from "../utils/football.js";
import {
  Trophy,
  Medal,
  Shield,
  Globe,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { useState } from "react";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import "./stats.css";

const sources = [
  "SK_Slavia_Prague",
  "ŠK_Slovan_Bratislava",
  "Sabah_FC_(Azerbaijan)",
  "List_of_English_football_champions",
  "List_of_German_football_champions",
  "List_of_Spanish_football_champions",
  "List_of_Italian_football_champions",
  "List_of_FA_Cup_finals",
  "DFB-Pokal",
  "Copa_del_Rey",
  "Coppa_Italia",
  "List_of_European_Cup_and_UEFA_Champions_League_finals",
  "List_of_UEFA_Cup_and_Europa_League_finals",
  ...[
    "Austrian",
    "Belgian",
    "Dutch",
    "French",
    "Greek",
    "Norwegian",
    "Portuguese",
    "Turkish",
    "Ukrainian",
  ].map((s) => "List_of_" + s + "_football_champions"),
];
const records = Object.fromEntries(
  trophyRecords.map((record) => [record.espnId, record]),
);
const domesticCups = [
  "FA Cup",
  "DFB-Pokal",
  "Copa del Rey",
  "Coppa Italia",
  "Domestic cups",
];
const categories = [
  ["leagueTitles", "League titles", Medal],
  ["domesticCups", "Domestic cups", Shield],
  ["championsLeague", "European Cup / Champions League", Trophy],
  ["europaLeague", "UEFA Cup / Europa League", Globe],
];

// Show the same totals and current competition positions for every selected club.
function ClubHonours({ teams, data, hour12 }) {
  const team = teams[0];
  const record = records[team.id];
  const matches = data
    .flatMap((feed, i) =>
      feed.games
        .filter((game) => game.teams.some((t) => t.id === team.id))
        .map((game) => ({ ...game, competition: competitionNames[i] })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const wiki = record?.wiki
    ? "https://en.wikipedia.org/wiki/" +
      encodeURIComponent(record.wiki.replaceAll(" ", "_"))
    : "https://en.wikipedia.org/wiki/Special:Search?search=" +
      encodeURIComponent(team.name + " football club");
  const total = categories.reduce(
    (sum, [field]) => sum + (record?.[field] ?? 0),
    0,
  );
  return (
    <aside className="card honours" aria-live="polite">
      <div className="profile-heading">
        <ClubCrest team={team} size={46} />
        <div className="grow min-w-0">
          <h1>{team.name}</h1>
          <small>{competitionNames[team.leagueIndex]}</small>
        </div>
        <div className="text-right">
          <strong>{record ? total : "—"}</strong>
          <small>Trophies</small>
        </div>
      </div>
      <dl className="honours-grid">
        {categories.map(([field, label, Icon]) => {
          if (field === "domesticCups") label = domesticCups[team.leagueIndex];
          if (field === "leagueTitles" && team.leagueIndex === 1)
            label = "German championships";
          return (
            <div key={field}>
              <dt>
                <Icon size={16} />
                {label}
              </dt>
              <dd>{record?.[field] ?? "—"}</dd>
            </div>
          );
        })}
      </dl>
      <div className="season-positions">
        {teams.map((entry) => (
          <div key={entry.leagueIndex}>
            <span>{competitionNames[entry.leagueIndex]}</span>
            <b>{formatPosition(entry.stats[0])}</b>
            <span>{entry.stats[8]} pts</span>
          </div>
        ))}
      </div>
      <a
        className="mt-3 flex items-center gap-2 rounded-2xl bg-canvas p-3 text-sm font-semibold"
        href={wiki}
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookOpen size={17} /> {team.name} on Wikipedia{" "}
        <ChevronRight className="ml-auto" size={16} />
      </a>
      <ClubMatches team={team} games={matches} hour12={hour12} />
    </aside>
  );
}

// Preserve the selected club while the user searches or reorders the standings.
export function Stats({ data, hour12, clubs, id, setClubId }) {
  const [query, setQuery] = useState("");
  const [league, setLeague] = useState("all");
  const [sort, setSort] = useRemembered("statsSort", 0, (value) =>
    [0, 1, 2].includes(value),
  );
  const sortField = ["leagueTitles", "championsLeague"][sort];
  const teams = clubs[id] || Object.values(clubs)[0];
  const results = Object.values(clubs)
    .filter(
      (entries) =>
        league === "all" ||
        entries.some((entry) => entry.leagueIndex === Number(league)),
    )
    .map((entries) => entries[0])
    .filter((team) => matchesSearch(team, query))
    .sort(
      (a, b) =>
        (sortField
          ? (records[b.id]?.[sortField] ?? -1) -
            (records[a.id]?.[sortField] ?? -1)
          : 0) || a.name.localeCompare(b.name),
    );
  function selectClub(team) {
    setClubId(team.id);
    if (matchMedia("(max-width: 799px)").matches) scrollToTop();
  }
  return (
    <section className="stats-page">
      <div className="stats-title">
        <h1>Trophy counts</h1>
        <small>Checked 15 December 2026</small>
      </div>
      <div className="stats-layout">
        <ClubHonours data={data} hour12={hour12} key={id} teams={teams} />
        <section className="card club-browser" aria-label="Club rankings">
          <div className="stats-tools">
            <SearchBox query={query} label="Find a club" onChange={setQuery} />
            <LeagueFilter league={league} setLeague={setLeague} />
          </div>
          <Tabs
            className="stats-sort"
            items={["League titles", "Champions Leagues", "A–Z"]}
            value={sort}
            onChange={setSort}
          />
          <div className="rank-grid rank-header">
            <span>
              {results.length} {results.length === 1 ? "club" : "clubs"}
            </span>
            <span>Titles</span>
            <span title="Champions League">UCL</span>
          </div>
          <div
            className="rank-list"
            key={JSON.stringify([query, league, sort])}
          >
            {results.map((team) => (
              <FormaAction
                tooltip={team.name}
                key={team.id}
                ref={revealOnEntry}
                className="rank-grid rank-club"
                aria-pressed={team.id === teams[0].id}
                onClick={() => selectClub(team)}
              >
                <span>
                  <ClubCrest team={team} size={23} />
                  {team.name}
                </span>
                <span>{records[team.id]?.leagueTitles ?? "—"}</span>
                <span>{records[team.id]?.championsLeague ?? "—"}</span>
                <ChevronRight size={15} />
              </FormaAction>
            ))}
            {!results.length && (
              <div className="p-6 text-center">
                <p>No matching clubs.</p>
                <FormaAction
                  className="mt-2 font-semibold underline"
                  onClick={() => {
                    setQuery("");
                    setLeague("all");
                  }}
                >
                  Clear filters
                </FormaAction>
              </div>
            )}
          </div>
        </section>
      </div>
      <section className="stats-sources">
        <Accordion
          items={[
            {
              title: "Sources and counting rules",
              content: (
                <>
                  <p>
                    Totals include the four competitions shown. A dash means the
                    count is unavailable. Domestic cup counts cover England,
                    Germany, Spain and Italy. Supercups and smaller cups are
                    excluded.
                  </p>
                  <div className="source-links">
                    {sources.map((source) => (
                      <a
                        key={source}
                        href={"https://en.wikipedia.org/wiki/" + source}
                      >
                        {source.replaceAll("_", " ")}
                      </a>
                    ))}
                  </div>
                </>
              ),
            },
          ]}
        />
      </section>
    </section>
  );
}
