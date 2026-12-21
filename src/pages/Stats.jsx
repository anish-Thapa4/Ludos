import { clubPath } from "../data/routes.mjs";
import { Dropdown } from "../components/Dropdown.jsx";
import { Star, SlidersHorizontal } from "lucide-react";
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
  "List_of_Coupe_de_France_finals",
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
function ClubHonours({ teams, data, hour12, tracked, track }) {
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
      <FormaAction
        className="watch-club"
        aria-pressed={tracked}
        onClick={() => track(team.id)}
      >
        <Star size={16} fill={tracked ? "currentColor" : "none"} />
        {tracked ? "Remove from My Clubs" : "Add to My Clubs"}
      </FormaAction>
      {record ? (
        <dl className="honours-grid">
          {categories.map(([field, label, Icon]) => {
            if (field === "domesticCups")
              label =
                team.leagueIndex === 15
                  ? "Coupe de France"
                  : (domesticCups[team.leagueIndex] ?? "Domestic cups");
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
      ) : (
        <small>Trophy counts are not available for this club.</small>
      )}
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
export function Stats({
  trackedIds,
  data,
  hour12,
  clubs,
  id,
  setClubId,
  track,
  tracked,
}) {
  const [query, setQuery] = useState("");
  const [expanded, expand] = useState(false);
  const [savedOnly, showSaved] = useState(false);
  const [honour, setHonour] = useState("any");
  const [minimum, setMinimum] = useState(0);
  const activeFilters =
    Number(savedOnly) + Number(honour !== "any") + Number(minimum > 0);
  function clearFilters() {
    setQuery("");
    setLeague("all");
    showSaved(false);
    setHonour("any");
    setMinimum(0);
  }
  function qualifies(team) {
    if (savedOnly && !trackedIds.includes(team.id)) return false;
    if (honour === "any" && !minimum) return true;
    const record = records[team.id];
    if (!record) return false;
    const count =
      honour === "any"
        ? categories.reduce((sum, [field]) => sum + (record[field] ?? 0), 0)
        : record[honour];
    return count >= Math.max(1, minimum);
  }
  const [league, setLeague] = useState("all");
  const [sort, setSort] = useRemembered("statsSort", 0, (value) =>
    [0, 1].includes(value),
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
    .filter((team) => matchesSearch(team, query) && qualifies(team))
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
        <ClubHonours
          track={track}
          tracked={tracked}
          data={data}
          hour12={hour12}
          key={id}
          teams={teams}
        />
        <section className="card club-browser" aria-label="Club rankings">
          <div className="stats-tools">
            <SearchBox query={query} label="Find a club" onChange={setQuery} />
            <LeagueFilter league={league} setLeague={setLeague} />
          </div>
          <div className="filter-bar">
            <FormaAction
              className="filter-trigger"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              <SlidersHorizontal size={15} />
              Filters{activeFilters ? " (" + activeFilters + ")" : ""}
            </FormaAction>
            {(activeFilters > 0 || query || league !== "all") && (
              <FormaAction onClick={clearFilters}>Clear filters</FormaAction>
            )}
          </div>
          {expanded && (
            <div className="extra-filters">
              <Tabs
                label="Club selection"
                items={["All clubs", "My Clubs"]}
                value={Number(savedOnly)}
                onChange={(i) => showSaved(!!i)}
              />
              <Dropdown
                label="Trophy type"
                options={[
                  { id: "any", name: "All trophies" },
                  { id: "leagueTitles", name: "League winners" },
                  { id: "domesticCups", name: "Domestic cup winners" },
                  { id: "championsLeague", name: "Champions League winners" },
                  { id: "europaLeague", name: "Europa League winners" },
                ]}
                value={honour}
                onChange={setHonour}
              />
              <Dropdown
                label="Minimum trophy wins"
                options={[0, 1, 3, 5, 10, 20].map((n) => ({
                  id: n,
                  name: n ? n + "+ wins" : "Any win count",
                }))}
                value={minimum}
                onChange={setMinimum}
              />
            </div>
          )}
          <Tabs
            className="stats-sort"
            items={["League titles", "Champions Leagues"]}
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
            key={JSON.stringify([
              query,
              league,
              sort,
              savedOnly,
              honour,
              minimum,
            ])}
          >
            {results.map((team) => (
              <a
                href={clubPath(team)}
                title={team.name}
                key={team.id}
                ref={revealOnEntry}
                className="rank-grid rank-club"
                aria-current={team.id === teams[0].id ? "page" : undefined}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  selectClub(team);
                }}
              >
                <span>
                  <ClubCrest team={team} size={23} />
                  {team.name}
                </span>
                <span>{records[team.id]?.leagueTitles ?? "—"}</span>
                <span>{records[team.id]?.championsLeague ?? "—"}</span>
                <ChevronRight size={15} />
              </a>
            ))}
            {!results.length && (
              <div className="p-6 text-center">
                <p>No matching clubs.</p>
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
                    Germany, Spain, Italy and France. Supercups and smaller cups
                    are excluded.
                  </p>
                  <div className="source-links">
                    <a href="https://www.fff.fr/448-les-clubs-les-plus-titres-en-coupe-de-france.html">
                      French Football Federation cup records
                    </a>
                    <a href="https://rsssf.org/tablesf/franchamp.html">
                      French league champions by club
                    </a>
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
