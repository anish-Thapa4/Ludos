import { MatchContext } from "./components/MatchStatus.jsx";
// The application shell owns shared state and connects it to the current
// route. Individual pages and dialogs are loaded only when requested.
import { lazy, Suspense, useState, useEffect } from "react";
import { useNavigation } from "./app/useNavigation.js";
import { useTrackedClubs } from "./app/useTrackedClubs.js";
import { PageView } from "./app/PageView.jsx";

import { usePreferences } from "./utils/usePreferences.js";
import { read } from "./utils/storage.js";
import { Badge, Action as FormaAction } from "@anish-thapa4/forma";
import { Share } from "./components/Season.jsx";
import { current, useArchive } from "./data/season.js";
import { tr } from "./utils/i18n.js";
import { CupProvider } from "./components/ClubCups.jsx";
import { Page, isCompetition, pages, clubPath } from "./data/routes.mjs";
import { ClubFeedLink } from "./components/ClubFeedLink.jsx";
import { LudosFooter } from "./components/LudosFooter.jsx";
import { UpdateStatus } from "./components/UpdateStatus.jsx";
import { competitionNames, scrollToTop } from "./utils/football.js";
import { useRefresh } from "./utils/useRefresh.js";
import { freshness } from "./utils/matchday.mjs";
import { startingFeeds, useCurrent } from "./data/useCurrent.js";
import { ArrowUp } from "lucide-react";
import { Navigation } from "./components/Navigation.jsx";
import { useClubChanges } from "./utils/useClubChanges.js";
import { ReminderProvider } from "./components/Reminder.jsx";
import { codes } from "./data/competitions.mjs";
const AppDialogs = lazy(() => import("./app/AppDialogs.jsx"));
const SeasonLinks = lazy(() => import("./components/SeasonLinks.jsx"));
const Install = lazy(() => import("./components/Install.jsx"));

/**
 * Collects club IDs whose current-season competition schedules must be loaded for the active page.
 * Includes sides from starred fixtures and predictions on My Clubs so they still load after an unfollow.
 * @param {number} page
 * @param {string} statsId
 * @param {{ saved: string[], clubs: object }} tracking
 * @param {string[]} sharedPair
 * @returns {string[]}
 */
function clubsForPage(page, statsId, { saved, clubs }, sharedPair) {
  if (page === Page.stats) return [statsId];
  if (page !== Page.home && page !== Page.myClubs) return [];
  // Fixture stars and predictions outlive an unfollow. Either known side
  // identifies the competition whose schedule we need.
  const ids = [...saved];
  if (saved.length >= 2) ids.push(...sharedPair);
  for (const key of ["starredFixtures", "predictions"]) {
    for (const item of read(key) ?? []) {
      if (item.season === current)
        ids.push(clubs[item.homeId] ? item.homeId : item.awayId);
    }
  }
  return ids;
}

/**
 * Builds the canonical share path and page type for the current route and active Stats section.
 * @param {{ page: number, path: string }} route
 * @param {string} section
 * @param {object} [team]
 * @returns {{ path: string, pageType: string | undefined }}
 */
function shareTarget({ page, path }, section, team) {
  if (page === Page.stats) {
    if (section === "Player")
      return { path: "stats/#players", pageType: "stats" };
    return { path: clubPath(team), pageType: "club" };
  }
  return {
    path,
    pageType: { [Page.leagues]: "league", [Page.cups]: "cup" }[page],
  };
}

/**
 * Root application shell coordinating preferences, routing, live refresh, club tracking, and page rendering.
 * @returns {import("react").JSX.Element}
 */
export function App() {
  const settings = usePreferences();
  const { preferences } = settings;
  const [data, setData] = useState(startingFeeds);
  const tracking = useTrackedClubs(data);
  const { clubs, primaryId, trackedIds, saved } = tracking;
  const navigation = useNavigation(
    preferences,
    clubs[primaryId]?.[0].leagueIndex,
  );
  const {
    route,
    setModal,
    compact,
    setCompact,
    showTop,
    preview,
    statsSection,
  } = navigation;
  const { page, league, cup, year, path, club: statsClub, navigate } = route;
  const live = useRefresh(
    data,
    setData,
    preferences.autoRefresh,
    trackedIds,
    page === Page.cups
      ? cup
      : page === Page.home
        ? (preview ?? league)
        : page === Page.stats
          ? (clubs[statsClub]?.[0].leagueIndex ?? league)
          : league,
  );
  const { refresh, refreshing, notice, active, now } = live;
  const hour12 =
    preferences.hour12 === "auto"
      ? new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
        }).resolvedOptions().hour12
      : preferences.hour12;
  const changes = useClubChanges(
    data,
    trackedIds,
    page === Page.myClubs || page === Page.home,
  );
  const statsId = clubs[statsClub]
    ? statsClub
    : (primaryId ?? data[league].table[0].id);
  const [match, onGame] = useState(() =>
    new URLSearchParams(location.search).get("match"),
  );
  // Back can also arrive while a match chunk or fixture is still loading.
  useEffect(() => {
    const back = () => onGame(null);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const hasDialog = !!(
    tracking.feedback ||
    navigation.modal ||
    tracking.shared ||
    match
  );
  const [playerOpen, setPlayerOpen] = useState(false);
  const [compareLink] = useState(
    () => new URLSearchParams(location.search).get("compare")?.split("-") ?? [],
  );
  const sharedPair =
    compareLink.length === 2 &&
    compareLink[0] !== compareLink[1] &&
    compareLink.every((id) => /^\d+$/.test(id) && clubs[id])
      ? compareLink
      : [];

  const competitionIndex = page === Page.cups ? cup : league;
  const historical = year !== current;
  const archive = useArchive(competitionIndex, year);
  let requested = null;
  if (typeof match === "string") requested = codes.indexOf(match.split(":")[0]);
  else if (match?.index != null) requested = match.index;
  else if (page === Page.home) requested = preview ?? league;
  else if (isCompetition(page) && !historical) requested = competitionIndex;
  const needs = useCurrent(
    data,
    setData,
    requested,
    clubsForPage(page, statsId, tracking, sharedPair),
  );
  const { updated, stale } = freshness(
    data,
    active,
    now,
    [Page.stats, Page.myClubs, Page.home].includes(page)
      ? codes.map((_, i) => i)
      : [competitionIndex],
  );
  /**
   * Toggles a club in the tracked list while keeping its profile visible if it was the default Stats club.
   * @param {string} id
   */
  function track(id) {
    const remove = trackedIds.includes(id);
    // Removing the default club on Stats should keep its profile on screen.
    if (page === Page.stats && !statsClub && remove && statsId === id)
      navigate(Page.stats, { club: id });

    tracking.toggleClub(id, () => {
      navigation.close();
      navigate(Page.myClubs);
      setCompact(false);
      scrollToTop();
    });
  }

  return (
    <MatchContext.Provider
      value={{
        live,
        data,
        clubs,
        goToClub(team) {
          onGame(null);
          navigation.showClubInLeague(team.leagueIndex, team.id);
        },
      }}
    >
      <ReminderProvider
        onGame={onGame}
        hour12={hour12}
        minutes={preferences.minutes}
        matchdays={preferences.matchdays}
      >
        <main
          className={page === Page.learn || page === Page.about ? "narrow" : ""}
        >
          <Navigation
            count={saved.length}
            compact={compact && preferences.collapse}
            setCompact={setCompact}
            page={page}
            competitionIndex={competitionIndex}
            navigate={navigate}
            setModal={setModal}
            refresh={refresh}
            refreshing={refreshing}
          />
          {page !== Page.home && (
            <div className="status-bar">
              <div className="page-label">
                <Badge>{tr(pages[page][0])}</Badge>
              </div>
              {page === Page.about ||
              page === Page.learn ||
              page === Page.feed ||
              page === Page.sources ? (
                <span className="grow border-b border-line" />
              ) : (
                <UpdateStatus
                  hour12={hour12}
                  updated={updated}
                  stale={stale}
                  refreshing={refreshing}
                  notice={notice}
                  archive={historical ? year : null}
                />
              )}
              {page === Page.myClubs ? (
                <ClubFeedLink inline />
              ) : (
                <Share
                  key={path}
                  {...shareTarget(route, statsSection, clubs[statsId]?.[0])}
                />
              )}
            </div>
          )}
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {tr(pages[page][0])}{" "}
            {isCompetition(page) ? competitionNames[competitionIndex] : ""}
          </span>
          <CupProvider data={data}>
            <PageView
              {...{
                navigation,
                tracking,
                live,
                needs,
                preferences,
                hour12,
                data,
                track,
                changes,
                onGame,
                sharedPair,
                statsId,
                setPlayerOpen,
                competitionIndex,
                archive,
              }}
            />
          </CupProvider>
          {isCompetition(page) && (
            <Suspense fallback={null}>
              <SeasonLinks
                id={competitionIndex}
                year={year}
                knockout={page === Page.cups}
              />
            </Suspense>
          )}
        </main>
        <LudosFooter
          navigate={navigate}
          setCompact={setCompact}
          setModal={setModal}
          updated={historical ? null : updated}
          hour12={hour12}
        />
        {showTop && (
          <FormaAction className="pill top" onClick={scrollToTop}>
            <ArrowUp size={16} />
            Top
          </FormaAction>
        )}

        {import.meta.env.PROD && (
          <Suspense fallback={null}>
            <Install
              tracked={saved.length > 0}
              busy={hasDialog || playerOpen}
            />
          </Suspense>
        )}
        {hasDialog && (
          <Suspense fallback={null}>
            <AppDialogs
              {...{
                navigation,
                settings,
                tracking,
                track,
                match,
                onGame,
                data,
                setData,
                hour12,
                playerOpen,
              }}
              loading={typeof match === "string" && needs.loading}
            />
          </Suspense>
        )}
      </ReminderProvider>
    </MatchContext.Provider>
  );
}
