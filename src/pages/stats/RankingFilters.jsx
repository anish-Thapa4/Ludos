// Search shortcuts, filters and sort controls for the trophy table.
import { tr } from "../../utils/i18n.js";
import { countryCode, countryName } from "../../utils/clubOrigin.js";
import { popularClubs } from "../../utils/clubs.js";
import { Dropdown } from "../../components/Dropdown.jsx";
import {
  SlidersHorizontal,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
} from "lucide-react";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { LeagueFilter } from "../../components/LeagueFilter.jsx";
import { competitionNames } from "../../utils/football.js";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { SearchBox } from "../../components/SearchBox.jsx";
import { Tabs } from "../../components/Tabs.jsx";
import { metrics } from "./rankings.js";
import { useState } from "react";
import { useRemembered } from "../../utils/useRemembered.js";

/**
 * Holds search, filter, mobile browse state, and persisted sort metric for the Stats club trophy table.
 */
export function useRankingFilters() {
  const [query, setQuery] = useState("");
  const [expanded, expand] = useState(false);
  const [savedOnly, showSaved] = useState(false);
  const [minimum, setMinimum] = useState(0);
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("all");
  const [descending, setDescending] = useState(true);
  const [browsing, browse] = useState(false);
  const [sort, setSort] = useRemembered("statsSort", 2, (value) =>
    metrics.some((m) => m.id === value),
  );
  const metric = metrics.find((m) => m.id === sort);
  const activeFilters =
    savedOnly || minimum > 0 || league !== "all" || !!country;
  function clearFilters() {
    setLeague("all");
    setCountry("");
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
  return {
    query,
    setQuery,
    expanded,
    expand,
    savedOnly,
    showSaved,
    minimum,
    setMinimum,
    league,
    setLeague,
    country,
    setCountry,
    descending,
    setDescending,
    browsing,
    browse,
    sort,
    setSort,
    metric,
    activeFilters,
    clearFilters,
    resetSearch,
  };
}

/**
 * Renders the search box, quick club shortcuts, expandable filter drawer, and sort controls for club rankings.
 * @param props
 */
export function RankingFilters({
  filters,
  clubSearchOrder,
  clubs,
  selectClub,
}) {
  const {
    query,
    setQuery,
    browse,
    expanded,
    expand,
    activeFilters,
    browsing,

    league,
    setLeague,
    country,
    setCountry,

    savedOnly,
    showSaved,
    minimum,
    setMinimum,
    metric,
    clearFilters,
    sort,
    setSort,
    descending,
    setDescending,
  } = filters;
  return (
    <>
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
                    <FormaAction key={team.id} onClick={() => selectClub(team)}>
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
          {expanded && <CountryFilter {...{ clubs, country, setCountry }} />}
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
            {tr("The minimum applies to")} {tr(metric.name).toLowerCase()}.
          </small>
        </div>
      </div>
      {activeFilters && (
        <div className="active-filters">
          <span>
            {[
              league !== "all" && competitionNames[league],
              countryName(country),
              savedOnly && tr("My Clubs"),
              minimum > 0 && minimum + "+ " + tr("wins"),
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
          aria-label={descending ? "Sort fewest first" : "Sort most first"}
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
    </>
  );
}

function CountryFilter({ clubs, country, setCountry }) {
  const regions = new Set(
    Object.values(clubs)
      .map(([team]) => countryCode(team))
      .filter(Boolean),
  );
  const countries = [...regions]
    .map((id) => ({ id, name: countryName(id) }))
    .sort((a, b) =>
      a.name.localeCompare(b.name, document.documentElement.lang || "en"),
    );
  return (
    <Dropdown
      label="Country"
      className="country-filter"
      value={country}
      options={[{ id: "", name: "All countries" }, ...countries]}
      onChange={setCountry}
    />
  );
}
