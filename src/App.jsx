import { MatchContext } from "./components/MatchStatus.jsx";
// The application shell owns shared state and connects it to the current
// route. Individual pages and dialogs are loaded only when requested.
import { lazy, Suspense, useState, useEffect } from "react";
import { useNavigation } from "./app/useNavigation.js";
import { useTrackedClubs } from "./app/useTrackedClubs.js";
import { PageView } from "./app/PageView.jsx";

import { usePreferences } from "./utils/usePreferences.js";
import { useStored } from "./utils/useStored.js";
import { Badge, Action as FormaAction } from "@anish-thapa4/forma";
import { Share } from "./components/Season.jsx";
import { current, useArchive } from "./data/season.js";
import { tr } from "./utils/i18n.js";

import { Page, isCompetition, pages, clubPath } from "./data/routes.mjs";
import { ClubFeedLink } from "./components/ClubFeedLink.jsx";
const LudosFooter = lazy(() =>
  import("./components/LudosFooter.jsx").then((m) => ({
    default: m.LudosFooter,
  })),
);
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

// A starred cup tie can involve two clubs outside the standings directory.
// Fetch its competition directly, even after a club is unfollowed.
function useSavedSchedules(page) {
  const [stars] = useStored("starredFixtures", []);
  const [predictions] = useStored("predictions", []);
  const [pinned] = useStored("favouriteCompetitions", []);
  if (page !== Page.home && page !== Page.myClubs) return [];
  return [
    ...(page === Page.home && Array.isArray(pinned) ? pinned : []),
    ...[stars, predictions].flatMap((items) =>
      items.filter((item) => item.season === current).map((item) => item.code),
    ),
  ];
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
  const pastMatch =
    historical &&
    (typeof match === "string"
      ? match.startsWith(codes[competitionIndex] + ":past-")
      : !!match && archive.feed?.games.includes(match.game));
  let requested = null;
  if (pastMatch) requested = null;
  else if (typeof match === "string")
    requested = codes.indexOf(match.split(":")[0]);
  else if (match?.index != null) requested = match.index;
  else if (page === Page.home) requested = preview ?? league;
  else if (isCompetition(page) && !historical) requested = competitionIndex;
  const needs = useCurrent(
    data,
    setData,
    page === Page.planner ? "all" : requested,
    page === Page.stats
      ? [statsId]
      : page === Page.myClubs && saved.length >= 2
        ? [...saved, ...sharedPair]
        : page === Page.home || page === Page.myClubs
          ? saved
          : [],
    useSavedSchedules(page),
  );
  const { updated, stale } = freshness(
    data,
    active,
    now,
    [Page.stats, Page.myClubs, Page.home, Page.planner].includes(page)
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
              page === Page.international ||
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
              {(isCompetition(page) || page === Page.planner) && (
                <ClubFeedLink
                  inline
                  href="./international/"
                  label="International"
                />
              )}
              {page === Page.international ? (
                <ClubFeedLink
                  inline
                  href="./learn/#international"
                  label="Learn"
                />
              ) : page === Page.planner ? (
                <ClubFeedLink inline href="./my-clubs/" label="My Clubs" />
              ) : page === Page.myClubs ? (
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
        <Suspense fallback={null}>
          <LudosFooter
            navigate={navigate}
            setCompact={setCompact}
            setModal={setModal}
            updated={historical || page === Page.international ? null : updated}
            hour12={hour12}
          />
        </Suspense>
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
              archive={pastMatch ? archive.feed : null}
              loading={
                typeof match === "string" &&
                (pastMatch ? !archive.feed && !archive.error : needs.loading)
              }
            />
          </Suspense>
        )}
      </ReminderProvider>
    </MatchContext.Provider>
  );
}
