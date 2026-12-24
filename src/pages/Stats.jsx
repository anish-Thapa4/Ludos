import { tr } from "../utils/i18n.js";
import * as standing from "../data/stats.mjs";
import "../styles/clubs.css";
import { ClubCups } from "../components/ClubCups.jsx";
import { scheduleFor } from "../utils/matchday.mjs";
import { coverage, popularClubs } from "../utils/clubs.js";
import { clubPath } from "../data/routes.mjs";
import { Dropdown } from "../components/Dropdown.jsx";
import {
  Star,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
  Trophy,
  Medal,
  Shield,
  Globe,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { Badge, Action as FormaAction, Accordion } from "@anish-thapa4/forma";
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
import { lazy, Suspense, useRef, useState } from "react";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs, Segments } from "../components/Tabs.jsx";
import "./stats/profile.css";
import "./stats/rankings.css";
import "./stats/leaderboard.css";
const Players = lazy(() => import("../components/Players.jsx"));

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

// Preserve the two earlier saved sort values. A new browser starts with all four categories.
const metrics = [
  { id: 2, name: "All trophies", field: "total" },
  { id: 0, name: "League titles", field: "leagueTitles" },
  { id: 3, name: "Domestic cups", field: "domesticCups" },
  { id: 1, name: "Champions League", field: "championsLeague" },
  { id: 4, name: "Europa League", field: "europaLeague" },
];
const competitionAliases = {
  0: "epl pl england",
  1: "germany",
  2: "spain",
  3: "italy",
  15: "france",
  4: "ucl",
  16: "uel",
  17: "uecl",
};
function matchesQuery(entries, query) {
  const term = query.trim().toLowerCase();
  const [team] = entries;
  if (matchesSearch(team, term)) return true;
  if (
    entries.some(
      ({ leagueIndex }) => competitionNames[leagueIndex].toLowerCase() === term,
    )
  )
    return true;
  return term
    .split(/\s+/)
    .every(
      (word) =>
        matchesSearch(team, word) ||
        entries.some(
          ({ leagueIndex: i }) =>
            ((word.length >= 3 || term.includes(" ")) &&
              competitionNames[i].toLowerCase().includes(word)) ||
            competitionAliases[i]?.split(" ").includes(word),
        ),
    );
}
function trophyCount(record, field) {
  if (!record) return null;
  if (field !== "total") return record[field] ?? null;
  return categories.reduce((sum, [key]) => sum + (record[key] ?? 0), 0);
}

// Show the same totals and current competition positions for every selected club.
function ClubHonours({
  loading,
  focusRef,
  teams,
  data,
  hour12,
  tracked,
  track,
}) {
  const team = teams[0];
  const record = records[team.id];
  const matches = scheduleFor(data, [team.id]);
  const wiki = record?.wiki
    ? "https://en.wikipedia.org/wiki/" +
      encodeURIComponent(record.wiki.replaceAll(" ", "_"))
    : "https://en.wikipedia.org/wiki/Special:Search?search=" +
      encodeURIComponent(team.name + " football club");
  const total = trophyCount(record, "total");
  return (
    <aside
      ref={focusRef}
      tabIndex={0}
      className="card honours"
      aria-live="polite"
    >
      <div className="profile-heading">
        <ClubCrest team={team} size={46} />
        <div className="grow min-w-0">
          <h1>{team.name}</h1>
          <small>{coverage(team)}</small>
        </div>
        <div className="text-right">
          <strong>{record ? total : "—"}</strong>
          <small>{tr("Trophies")}</small>
        </div>
      </div>
      <FormaAction
        className="watch-club"
        aria-pressed={tracked}
        onClick={() => track(team.id)}
      >
        <Star size={16} fill={tracked ? "currentColor" : "none"} />
        {tracked ? tr("Remove from My Clubs") : tr("Add to My Clubs")}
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
                  {tr(label)}
                </dt>
                <dd>{record?.[field] ?? "—"}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <small>{tr("Trophy counts are not available for this club.")}</small>
      )}
      <div className="season-positions">
        {teams.map((entry) => (
          <div key={entry.leagueIndex}>
            <span>{competitionNames[entry.leagueIndex]}</span>
            <b>{formatPosition(standing.rank(entry))}</b>
            <span>{standing.points(entry)} pts</span>
          </div>
        ))}
      </div>
      <a
        className="mt-3 flex items-center gap-2 rounded-2xl bg-canvas p-3 text-sm font-semibold"
        href={wiki}
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookOpen size={17} /> {team.name} {tr("on Wikipedia")}{" "}
        <ChevronRight className="ml-auto" size={16} />
      </a>
      {loading ? (
        <div role="status">{tr("Loading matches…")}</div>
      ) : (
        <>
          <ClubCups team={team} />
          <ClubMatches team={team} games={matches} hour12={hour12} />
        </>
      )}
    </aside>
  );
}

// Preserve the selected club while the user searches or reorders the standings.
export function Stats({
  statsSection,
  setStatsSection,
  setPlayerOpen,
  loading,
  clubSearchOrder,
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
  const [minimum, setMinimum] = useState(0);
  const [league, setLeague] = useState("all");
  const [descending, setDescending] = useState(true);
  const [browsing, browse] = useState(false);
  const [sort, setSort] = useRemembered("statsSort", 2, (value) =>
    metrics.some((m) => m.id === value),
  );
  const metric = metrics.find((m) => m.id === sort);
  const teams = clubs[id] || Object.values(clubs)[0];
  const activeFilters = savedOnly || minimum > 0 || league !== "all";
  const search = useRef(null);
  const profile = useRef(null);
  function clearFilters() {
    setLeague("all");
    showSaved(false);
    setMinimum(0);
    browse(true);
  }
  function resetSearch() {
    clearFilters();
    setQuery("");
    setSort(2);
    setDescending(true);
    expand(false);
  }
  const results = Object.values(clubs)
    .filter(
      (entries) =>
        league === "all" || entries.some((team) => team.leagueIndex === league),
    )
    .filter((entries) => !savedOnly || trackedIds.includes(entries[0].id))
    .filter((entries) => matchesQuery(entries, query))
    .map(([team]) => ({
      team,
      wins: trophyCount(records[team.id], metric.field),
    }))
    .filter(({ wins }) => !minimum || wins >= minimum)
    .sort((a, b) => {
      if ((a.wins == null) !== (b.wins == null)) return a.wins == null ? 1 : -1;
      return (
        (descending ? b.wins - a.wins : a.wins - b.wins) ||
        a.team.name.localeCompare(b.team.name)
      );
    });
  function selectClub(team) {
    setClubId(team.id);
    browse(false);
    if (matchMedia("(max-width: 799px)").matches) {
      expand(false);
      scrollToTop();
      requestAnimationFrame(() =>
        profile.current?.focus({ preventScroll: true }),
      );
    }
  }
  function keyboard(event) {
    const input = search.current.querySelector("input");
    const links = [...search.current.querySelectorAll(".rank-club")];
    const index = links.indexOf(event.target);
    if (event.key === "Escape") {
      expand(false);
      browse(false);
      input.blur();
    }
    if (event.target !== input && index < 0) return;
    if (event.key === "Enter" && event.target === input && results.length) {
      event.preventDefault();
      selectClub(results[0].team);
    }
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      browse(true);
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      requestAnimationFrame(() => (next < 0 ? input : links[next])?.focus());
    }
  }
  return (
    <section className="stats-page">
      <div className="stats-sections">
        <Segments
          shortTooltip
          label={tr("Stats section")}
          values={["Club", "Player"]}
          value={statsSection}
          onChange={setStatsSection}
        />
      </div>
      {statsSection === "Player" ? (
        <Suspense fallback={<p>{tr("Loading players…")}</p>}>
          <Players {...{ trackedIds, clubs, setPlayerOpen }} />
        </Suspense>
      ) : (
        <>
          <div className="stats-title">
            <h1>{tr("Trophies")}</h1>
            <small>{tr("Checked 15 December 2026")}</small>
          </div>
          <div className="stats-layout">
            <section
              ref={search}
              className="card club-browser"
              data-browsing={browsing}
              aria-label={tr("Club rankings")}
              onKeyDown={keyboard}
            >
              <div className="stats-tools">
                <div onFocus={() => browse(true)} onClick={() => browse(true)}>
                  <SearchBox
                    query={query}
                    label={tr("Find a club")}
                    onChange={(value) => {
                      setQuery(value);
                      browse(true);
                    }}
                  />
                </div>
                <FormaAction
                  className="filter-trigger"
                  aria-label={tr("Filters")}
                  tooltip={tr("Filters")}
                  aria-expanded={expanded}
                  aria-controls="stats-filters"
                  data-filtered={activeFilters}
                  onClick={() => {
                    expand(!expanded);
                    browse(true);
                  }}
                >
                  <SlidersHorizontal size={19} />
                </FormaAction>
              </div>
              {browsing && !expanded && !activeFilters && !query.trim() && (
                <div className="club-shortcuts">
                  {clubSearchOrder === "league" ? (
                    <LeagueFilter {...{ league, setLeague }} />
                  ) : (
                    <>
                      <small>{tr("Popular clubs")}</small>
                      <div>
                        {popularClubs
                          .map((id) => clubs[id]?.[0])
                          .filter(Boolean)
                          .map((team) => (
                            <FormaAction
                              key={team.id}
                              onClick={() => selectClub(team)}
                            >
                              <ClubCrest team={team} size={20} />
                              {team.name}
                            </FormaAction>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              <div id="stats-filters" hidden={!expanded}>
                <div className="extra-filters">
                  <Tabs
                    label={tr("Club selection")}
                    items={["All clubs", "My Clubs"]}
                    value={Number(savedOnly)}
                    onChange={(i) => showSaved(!!i)}
                  />
                  <LeagueFilter league={league} setLeague={setLeague} />
                  <Dropdown
                    label={tr("Minimum trophy wins")}
                    options={[0, 1, 3, 5, 10, 20].map((n) => ({
                      id: n,
                      name: n ? n + "+ " + tr("wins") : tr("Any win count"),
                    }))}
                    value={minimum}
                    onChange={setMinimum}
                  />
                  <small>
                    {tr("The minimum applies to")}{" "}
                    {tr(metric.name).toLowerCase()}.
                  </small>
                </div>
              </div>
              {activeFilters && (
                <div className="active-filters">
                  <span>
                    {[
                      league !== "all" && competitionNames[league],
                      savedOnly && "My Clubs",
                      minimum > 0 && minimum + "+ wins",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <FormaAction onClick={clearFilters}>
                    {tr("Clear filters")}
                  </FormaAction>
                </div>
              )}
              <div className="stats-sort">
                <Dropdown
                  label={tr("Rank by")}
                  value={sort}
                  options={metrics}
                  onChange={(value) => {
                    setSort(value);
                    browse(true);
                  }}
                />
                <FormaAction
                  className="sort-direction"
                  aria-label={
                    descending ? "Sort fewest first" : "Sort most first"
                  }
                  onClick={() => {
                    setDescending(!descending);
                    browse(true);
                  }}
                >
                  {descending ? (
                    <ArrowDownWideNarrow size={18} />
                  ) : (
                    <ArrowUpNarrowWide size={18} />
                  )}
                </FormaAction>
              </div>
              <div className="ranking-heading">
                <span role="status">
                  {results.length}{" "}
                  {results.length === 1 ? tr("club") : tr("clubs")}
                </span>
                <FormaAction
                  className="mobile"
                  aria-expanded={browsing}
                  onClick={() => {
                    if (browsing) expand(false);
                    browse(!browsing);
                  }}
                >
                  {browsing ? tr("Show profile") : tr("Browse clubs")}{" "}
                  <ChevronDown size={14} />
                </FormaAction>
                <span className="desktop">{tr(metric.name)}</span>
              </div>
              <div
                className="rank-list"
                role={results.length ? "table" : undefined}
                aria-label={results.length ? tr("Club rankings") : undefined}
                key={JSON.stringify([
                  query,
                  league,
                  sort,
                  descending,
                  savedOnly,
                  minimum,
                ])}
              >
                {results.length > 0 && (
                  <div className="sr-only" role="row">
                    <span role="columnheader">{tr("Team")}</span>
                    <span
                      role="columnheader"
                      aria-sort={descending ? "descending" : "ascending"}
                    >
                      {tr(metric.name)}
                    </span>
                  </div>
                )}
                {results.map(({ team, wins }, index) => (
                  <div
                    role="row"
                    className="rank-grid"
                    key={team.id}
                    ref={revealOnEntry}
                  >
                    <div role="cell">
                      <a
                        href={clubPath(team)}
                        title={team.name}
                        className="rank-club"
                        aria-current={
                          team.id === teams[0].id ? "page" : undefined
                        }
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
                        <span className="rank-order" aria-hidden="true">
                          {index + 1}
                        </span>
                        <ClubCrest team={team} size={24} />
                        <span>
                          {team.name}
                          <small>{coverage(team)}</small>
                        </span>
                      </a>
                    </div>
                    <b
                      role="cell"
                      aria-label={
                        wins == null
                          ? "Count unavailable"
                          : wins + " " + metric.name
                      }
                    >
                      <Badge>{wins ?? "—"}</Badge>
                    </b>
                    <ChevronRight size={15} />
                  </div>
                ))}
                {!results.length && (
                  <div className="p-6 text-center search-miss">
                    <p>
                      {savedOnly && !trackedIds.length
                        ? "You haven’t followed any clubs yet."
                        : tr("No matching clubs.")}
                    </p>
                    <FormaAction
                      className="pill mt-3 mx-auto"
                      onClick={resetSearch}
                    >
                      {tr("Reset search")}
                    </FormaAction>
                  </div>
                )}
              </div>
            </section>
            <ClubHonours
              loading={loading}
              focusRef={profile}
              track={track}
              tracked={tracked}
              data={data}
              hour12={hour12}
              key={id}
              teams={teams}
            />
          </div>
          <section className="stats-sources">
            <Accordion
              items={[
                {
                  title: tr("Sources and counting rules"),
                  content: (
                    <>
                      <p>
                        Totals include the four competitions shown. A dash means
                        the count is unavailable. Domestic cup counts cover
                        England, Germany, Spain, Italy and France. Supercups and
                        smaller cups are excluded.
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
        </>
      )}
    </section>
  );
}
