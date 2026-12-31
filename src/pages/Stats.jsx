import { CountryFlag } from "../components/CountryFlag.jsx";
import { countryCode as originCode } from "../utils/clubCountry.js";
import { trackEvent } from "../utils/appEvents.js";
// Keep the club selection and filters mounted when switching to the player board.
import { tr } from "../utils/i18n.js";
import "../styles/clubs.css";
import { clubLabel } from "../utils/clubOrigin.js";
import { clubPath } from "../data/routes.mjs";
import {
  ChartColumn as EmptyIcon,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  EmptyState,
  Loading,
  Badge,
  Action as FormaAction,
} from "@anish-thapa4/forma";
import { revealOnEntry } from "../utils/motion.js";
import { scrollToTop } from "../utils/football.js";
import { lazy, Suspense, useRef } from "react";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { Segments } from "../components/Tabs.jsx";
import "./stats/profile.css";
import "./stats/rankings.css";
import "./stats/leaderboard.css";
const ClubHonours = lazy(() =>
  import("./stats/ClubHonours.jsx").then((m) => ({ default: m.ClubHonours })),
);
const TrophySources = lazy(() =>
  import("./stats/ClubHonours.jsx").then((m) => ({ default: m.TrophySources })),
);
import { RankingFilters, useRankingFilters } from "./stats/RankingFilters.jsx";
import { rankClubs } from "./stats/rankings.js";

const Players = lazy(() => import("../components/Players.jsx"));

/**
 * Stats page presenting searchable club trophy rankings, detailed club honours, and the lazy-loaded player leaderboard.
 * Preserves selected club and filter state when switching between Club and Player sections.
 * @param props
 */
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
  const filters = useRankingFilters();
  const {
    browse,
    browsing,
    expand,
    query,
    league,
    sort,
    descending,
    savedOnly,
    minimum,
    metric,
    resetSearch,
  } = filters;
  const results = rankClubs(clubs, trackedIds, filters);
  const teams = clubs[id] || Object.values(clubs)[0];
  const search = useRef(null);
  const profile = useRef(null);
  /**
   * Navigates to a club's profile and, on narrow viewports, collapses the browser list and focuses the profile.
   * @param team
   */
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
  /**
   * Handles arrow navigation, Enter selection, and Escape dismissal across the club search input and result links.
   * @param event
   */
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
          onChange={(value) => {
            if (value === "Player" && value !== statsSection)
              trackEvent("player_board");
            setStatsSection(value);
          }}
        />
      </div>
      {statsSection === "Player" ? (
        <Suspense fallback={<Loading label={tr("Loading players…")} />}>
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
              <RankingFilters
                {...{ filters, clubSearchOrder, clubs, selectClub }}
              />{" "}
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
                  filters.country,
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
                          <small>
                            <CountryFlag code={originCode(team)} size={16} />{" "}
                            {clubLabel(team)}
                          </small>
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
                    <EmptyState
                      icon={<EmptyIcon size={24} />}
                      title={
                        savedOnly && !trackedIds.length
                          ? "You haven’t followed any clubs yet."
                          : tr("No matching clubs.")
                      }
                    />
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
          <TrophySources />
        </>
      )}
    </section>
  );
}
