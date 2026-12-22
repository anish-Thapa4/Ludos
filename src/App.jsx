import { tr } from "./utils/i18n.js";
import { proposal, importClubs } from "./utils/tracking.mjs";
import { CupProvider } from "./components/ClubCups.jsx";
import { defaults, usePreferences } from "./utils/usePreferences.js";
import { Page, isCompetition, pages, clubPath } from "./data/routes.mjs";
import { Badge, Notice, Action as FormaAction } from "@anish-thapa4/forma";
import { LudosFooter } from "./components/LudosFooter.jsx";
import { read, save } from "./utils/storage.js";
import { useRemembered } from "./utils/useRemembered.js";
import {
  useState,
  useEffect,
  Suspense,
  lazy,
  useCallback,
  useMemo,
} from "react";
import { clubIndex } from "./utils/clubs.js";
import { Skeleton } from "./components/Skeleton.jsx";
import { Toast } from "./components/Toast.jsx";

import { UpdateStatus } from "./components/UpdateStatus.jsx";
import { competitionNames, scrollToTop } from "./utils/football.js";

import { useRefresh } from "./utils/useRefresh.js";
import { freshness } from "./utils/matchday.mjs";
import { startingFeeds, useCurrent } from "./data/useCurrent.js";

import { useRouter } from "./utils/useRouter.js";
import { ArrowUp } from "lucide-react";

import { Sheet } from "./components/Sheet.jsx";
const Search = lazy(() => import("./components/Search.jsx"));
const SettingsPanel = lazy(() =>
  import("./components/SettingsPanel.jsx").then((m) => ({
    default: m.SettingsPanel,
  })),
);

import { Navigation } from "./components/Navigation.jsx";

import { useClubChanges } from "./utils/useClubChanges.js";
import { ReminderProvider } from "./components/Reminder.jsx";

import { current, useArchive, yearsFor } from "./data/season.js";
import { codes } from "./data/competitions.mjs";
import { SeasonLinks, SeasonPicker, Share } from "./components/Season.jsx";
import { planFirstStar, trackEvent } from "./utils/analytics.mjs";
const MatchPage = lazy(() => import("./components/MatchPage.jsx"));
const Install = lazy(() => import("./components/Install.jsx"));
const MyClubs = lazy(() =>
  import("./pages/MyClubs.jsx").then((m) => ({ default: m.MyClubs })),
);
const Stats = lazy(() =>
  import("./pages/Stats.jsx").then((m) => ({ default: m.Stats })),
);
const Cups = lazy(() =>
  import("./pages/Cups.jsx").then((m) => ({ default: m.Cups })),
);
const Learn = lazy(() =>
  import("./pages/Learn.jsx").then((m) => ({ default: m.Learn })),
);
const About = lazy(() =>
  import("./pages/About.jsx").then((m) => ({ default: m.About })),
);
const Leagues = lazy(() =>
  import("./pages/Leagues.jsx").then((m) => ({ default: m.Leagues })),
);
const Home = lazy(() =>
  import("./pages/Home.jsx").then((m) => ({ default: m.Home })),
);
// Coordinates page selection, saved clubs, theme and refreshed ESPN snapshots.
export function App() {
  const { preferences, setPreferences, changePreference, theme, setTheme } =
    usePreferences();
  const [wide, setWide] = useState(innerWidth >= 800);
  useEffect(() => {
    const sync = () => setWide(innerWidth >= 800);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [data, setData] = useState(startingFeeds),
    [preview, setPreview] = useState(null),
    [tabs, setTabs] = useRemembered(
      "leagueTabs",
      {},
      (value) =>
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.values(value).every((tab) => [0, 1, 2].includes(tab)),
    ),
    [query, setQuery] = useState(""),
    [activeModal, setModal] = useState(""),
    [trackedIds, setTrackedIds] = useState(() => read("trackedClubs") || []),
    [compact, setCompact] = useState(false),
    [top, up] = useState(false);
  const { refresh, refreshing, notice, active, now } = useRefresh(
    data,
    setData,
    preferences.autoRefresh,
    trackedIds,
  );
  const modal = activeModal;
  const [feedback, setFeedback] = useState(null);
  const dismiss = useCallback(() => setFeedback(null), []);
  const [focusClub, setFocusClub] = useState(null);
  const [primary, setPrimary] = useState(() => read("primaryClub"));
  const clubs = useMemo(() => clubIndex(data), [data]);
  const available = useMemo(
    () => trackedIds.filter((id) => clubs[id]),
    [trackedIds, clubs],
  );
  const primaryId = available.includes(primary) ? primary : available[0];
  const saved = useMemo(
    () =>
      available.toSorted(
        (a, b) => Number(b === primaryId) - Number(a === primaryId),
      ),
    [available, primaryId],
  );
  const [shared, setShared] = useState(() =>
    proposal(new URL(location.href), new URL(document.baseURI), clubs),
  );
  function dismissImport() {
    const url = new URL(location.href);
    url.searchParams.delete("track");
    url.searchParams.delete("primary");
    history.replaceState(history.state, "", url);
    setShared(null);
  }
  function acceptImport(replace) {
    const next = importClubs(shared, trackedIds, primaryId, replace);
    storeClubs(next.ids);
    choosePrimary(next.primary);
    save("onboarded", true);
    dismissImport();
    trackEvent("tracking_link_import");
    setFeedback({
      message: "My Clubs updated",
      label: "View",
      action: () => navigate(Page.myClubs),
    });
  }
  const hour12 =
    preferences.hour12 === "auto"
      ? new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
        }).resolvedOptions().hour12
      : preferences.hour12;
  function choosePrimary(id) {
    setPrimary(id);
    save("primaryClub", id);
  }
  const {
    page,
    league,
    cup,
    year,
    path,
    club: statsClub,
    navigate,
  } = useRouter(preferences, clubs[primaryId]?.[0].leagueIndex, () => {
    setModal("");
    setQuery("");
    setCompact(false);
  });
  const changes = useClubChanges(
    data,
    trackedIds,
    page === Page.myClubs || page === Page.home,
  );
  const statsId = clubs[statsClub]
    ? statsClub
    : (primaryId ?? data[league].table[0].id);
  const requested =
    page === Page.home
      ? (preview ?? league)
      : isCompetition(page) && year === current
        ? page === Page.cups
          ? cup
          : league
        : null;
  const [match, onGame] = useState(() =>
    new URLSearchParams(location.search).get("match"),
  );
  const [statsSection, setStatsSection] = useState(() =>
    location.hash === "#players" ||
    /^\d+$/.test(new URLSearchParams(location.search).get("player"))
      ? "Player"
      : "Club",
  );
  useEffect(() => {
    if (page !== Page.stats) {
      setStatsSection("Club");
      return;
    }
    function openPlayers() {
      if (location.hash !== "#players") return;
      setStatsSection("Player");
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      scrollToTop();
    }
    openPlayers();
    window.addEventListener("hashchange", openPlayers);
    return () => window.removeEventListener("hashchange", openPlayers);
  }, [page]);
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
  const needs = useCurrent(
    data,
    setData,
    typeof match === "string" ? codes.indexOf(match.split(":")[0]) : requested,
    page === Page.stats
      ? [statsId]
      : page === Page.myClubs
        ? [
            ...saved,
            ...(saved.length >= 2 ? sharedPair : []),
            ...["starredFixtures", "predictions"].flatMap((key) =>
              (read(key) ?? [])
                .filter((item) => item.season === current)
                .map((item) =>
                  clubs[item.homeId] ? item.homeId : item.awayId,
                ),
            ),
          ]
        : page === Page.home
          ? saved
          : [],
  );
  useEffect(() => {
    if (page !== Page.home) setPreview(null);
  }, [page]);
  const setSeason = (year) => navigate(page, { year });
  function showStats(id) {
    setCompact(false);
    navigate(Page.stats, { club: id });
    scrollToTop();
  }
  const competitionIndex = page === Page.cups ? cup : league,
    archive = useArchive(competitionIndex, year),
    historical = year !== current,
    competition = historical ? archive.feed : data[competitionIndex],
    picker = (
      <SeasonPicker
        id={competitionIndex}
        year={year}
        change={(next) => {
          setQuery("");
          setSeason(next);
        }}
      />
    ),
    { updated, stale } = freshness(
      data,
      active,
      now,
      [Page.stats, Page.myClubs, Page.home].includes(page)
        ? codes.map((_, i) => i)
        : [competitionIndex],
    ),
    close = () => {
      setModal("");
    };

  useEffect(() => {
    function search(event) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      event.preventDefault();
      if (document.querySelector(".club-dialog input")) {
        document.querySelector(".club-dialog input").select();
        return;
      }
      if (document.querySelector("dialog[open]") && !activeModal) return;

      setModal("Search clubs");
    }
    window.addEventListener("keydown", search);
    return () => window.removeEventListener("keydown", search);
  }, [activeModal]);
  function storeClubs(ids) {
    setTrackedIds(ids);
    save("trackedClubs", ids);
  }
  function track(id) {
    const remove = trackedIds.includes(id);
    const next = remove
      ? trackedIds.filter((x) => x !== id)
      : [...trackedIds, id];
    storeClubs(next);
    if (!remove) {
      const star = planFirstStar(read("analytics"));
      if (star.events.length) {
        save("analytics", star.state);
        trackEvent("club_starred_first");
      }
    }
    save("onboarded", true);
    // Removing the default club on Stats should keep its profile on screen.
    if (page === Page.stats && !statsClub && remove && statsId === id)
      navigate(Page.stats, { club: id });
    if (remove && id === primaryId)
      choosePrimary(next.find((x) => clubs[x]) ?? null);
    setFeedback({
      message:
        clubs[id][0].name +
        (remove ? " removed from My Clubs" : " added to My Clubs"),
      label: remove ? "Undo" : "View",
      action: remove
        ? () => {
            storeClubs(trackedIds);
            choosePrimary(primaryId);
          }
        : () => {
            close();
            navigate(Page.myClubs);
            setCompact(false);
            scrollToTop();
          },
    });
  }
  const toast = feedback && (
    <Toast key={feedback.message} notice={feedback} dismiss={dismiss} />
  );
  function showClubInLeague(leagueIndex, clubId) {
    navigate(Page.leagues, { id: leagueIndex, year: current });
    setQuery("");
    close();
    setTabs((previous) => ({ ...previous, [leagueIndex]: 0 }));
    setFocusClub(clubId);
  }
  useEffect(() => {
    let last = 0;
    let keyboard = false;
    function showNavigation(event) {
      if (event.key === "Tab") {
        keyboard = true;
        setCompact(false);
      }
    }
    function pointer() {
      keyboard = false;
    }
    window.addEventListener("keydown", showNavigation);
    window.addEventListener("pointerdown", pointer);
    window.addEventListener("wheel", pointer);

    function scroll() {
      let y = scrollY;
      if (Math.abs(y - last) > 5 || y < 60) {
        setCompact(!keyboard && y > 90 && y > last);
        last = y;
      }
      up(y > Math.min(240, innerHeight * 0.25));
    }
    window.addEventListener("scroll", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", showNavigation);
      window.removeEventListener("pointerdown", pointer);
      window.removeEventListener("wheel", pointer);
    };
  }, []);
  const select = (i) => {
    navigate(page, {
      id: i,
      year: yearsFor(i).includes(year) ? year : current,
    });
    setQuery("");
    close();
  };
  return (
    <ReminderProvider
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
        />{" "}
        {page !== Page.home && (
          <div className="status-bar">
            <div className="page-label">
              <Badge>{tr(pages[page][0])}</Badge>
            </div>
            {page === Page.about || page === Page.learn ? (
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
            {page !== Page.myClubs && (
              <Share
                key={path}
                path={
                  page === Page.stats
                    ? statsSection === "Player"
                      ? "stats/#players"
                      : clubPath(clubs[statsId][0])
                    : path
                }
                pageType={
                  page === Page.leagues
                    ? "league"
                    : page === Page.cups
                      ? "cup"
                      : page === Page.stats
                        ? statsSection === "Player"
                          ? "stats"
                          : "club"
                        : undefined
                }
              />
            )}
          </div>
        )}
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {tr(pages[page][0])}{" "}
          {isCompetition(page) ? competitionNames[competitionIndex] : ""}
        </span>
        <CupProvider data={data}>
          <div key={page} className="page-content">
            <Suspense
              fallback={
                <Skeleton page={page} label={"Loading " + tr(pages[page][0])} />
              }
            >
              {needs.error && (
                <div className="card p-5" role="status">
                  Some schedules couldn’t load. Showing available scores.{" "}
                  <button className="underline" onClick={needs.retry}>
                    {tr("Retry")}
                  </button>
                </div>
              )}
              {needs.loading && page !== Page.home && page !== Page.stats ? (
                <Skeleton page={page} label={tr("Loading matches…")} />
              ) : (
                <>
                  {page === Page.home && (
                    <Home
                      loading={needs.loading}
                      preview={preview}
                      select={setPreview}
                      clubSearchOrder={preferences.clubSearchOrder}
                      hour12={hour12}
                      openTab={(id, tab) =>
                        setTabs((old) => ({ ...old, [id]: tab }))
                      }
                      trackedIds={saved}
                      openPicker={() => setModal("Track a club")}
                      {...{
                        data,
                        league,
                        track,
                        clubs,
                        changes,
                        active,
                        refreshing,
                        notice,
                        dismiss,
                      }}
                    />
                  )}
                  {page === Page.about && <About />}
                  {isCompetition(page) && !competition && (
                    <div role="status" className="card p-5">
                      {archive.error ? (
                        <Notice title="Couldn’t load this season.">
                          {" "}
                          <button className="underline" onClick={archive.retry}>
                            {tr("Retry")}
                          </button>{" "}
                          ·{" "}
                          <button
                            className="underline"
                            onClick={() => setSeason(current)}
                          >
                            {tr("Current season")}
                          </button>
                        </Notice>
                      ) : (
                        <Skeleton page={page} label={tr("Loading season…")} />
                      )}
                    </div>
                  )}
                  {page === Page.leagues && competition && (
                    <Leagues
                      onGame={onGame}
                      focusClub={focusClub}
                      setFocusClub={setFocusClub}
                      hour12={hour12}
                      picker={picker}
                      showStats={historical ? null : showStats}
                      track={track}
                      visibleRows={preferences.visibleRows}
                      trackedIds={trackedIds}
                      league={league}
                      select={select}
                      competition={competition}
                      tab={
                        historical && tabs[league] === 2
                          ? 0
                          : (tabs[league] ?? 0)
                      }
                      setTab={(tab) =>
                        setTabs((previous) => ({ ...previous, [league]: tab }))
                      }
                      query={query}
                      setQuery={setQuery}
                      wide={wide}
                    />
                  )}
                  {page === Page.cups && competition && (
                    <Cups
                      cup={cup}
                      competition={competition}
                      picker={picker}
                      select={select}
                    />
                  )}{" "}
                  {page === Page.learn && <Learn data={data} />}
                  {page === Page.stats && (
                    <Stats
                      statsSection={statsSection}
                      setStatsSection={setStatsSection}
                      setPlayerOpen={setPlayerOpen}
                      loading={needs.loading}
                      clubSearchOrder={preferences.clubSearchOrder}
                      trackedIds={trackedIds}
                      hour12={hour12}
                      data={data}
                      clubs={clubs}
                      setClubId={(club) => navigate(Page.stats, { club })}
                      id={statsId}
                      track={track}
                      tracked={trackedIds.includes(statsId)}
                    />
                  )}
                  {page === Page.myClubs && (
                    <MyClubs
                      onGame={onGame}
                      setPlayerOpen={setPlayerOpen}
                      shared={sharedPair}
                      clubSearchOrder={preferences.clubSearchOrder}
                      hour12={hour12}
                      changes={changes}
                      choosePrimary={choosePrimary}
                      clubs={clubs}
                      trackedIds={saved}
                      data={data}
                      track={track}
                      openPicker={() => setModal("Track a club")}
                      onLeagueSelect={showClubInLeague}
                    />
                  )}
                </>
              )}{" "}
            </Suspense>
          </div>
        </CupProvider>
        {isCompetition(page) && (
          <SeasonLinks
            id={competitionIndex}
            year={year}
            knockout={page === Page.cups}
          />
        )}
      </main>
      <LudosFooter
        navigate={navigate}
        setCompact={setCompact}
        setModal={setModal}
        updated={historical ? null : updated}
        hour12={hour12}
      />
      {top && (
        <FormaAction className="on pill top" onClick={scrollToTop}>
          <ArrowUp size={16} />
          Top
        </FormaAction>
      )}
      {import.meta.env.PROD && (
        <Suspense fallback={null}>
          <Install
            tracked={saved.length > 0}
            busy={!!(feedback || modal || shared || playerOpen || match)}
          />
        </Suspense>
      )}
      {match && !needs.loading && !shared && !modal && !playerOpen && (
        <Suspense fallback={null}>
          <MatchPage
            {...{ match, data, hour12 }}
            onClose={() => onGame(null)}
          />
        </Suspense>
      )}
      {modal !== "Track a club" && toast}
      {shared && (
        <Sheet title="Add shared clubs?" close={dismissImport}>
          <div className="grid gap-3">
            <div className="club-results">
              {shared.ids.map((id) => (
                <p key={id}>
                  {clubs[id][0].name}
                  {id === shared.primary && " · Shared primary"}
                </p>
              ))}
            </div>
            {shared.skipped > 0 && (
              <small>Unavailable clubs skipped · {shared.skipped}</small>
            )}
            {trackedIds.length > 0 && (
              <p>
                Add keeps your clubs and primary. Replace removes your list and
                uses the shared clubs.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <FormaAction
                className="pill on"
                onClick={() => acceptImport(false)}
              >
                {tr("Add")}
              </FormaAction>
              {trackedIds.length > 0 && (
                <FormaAction
                  className="pill"
                  onClick={() => acceptImport(true)}
                >
                  Replace
                </FormaAction>
              )}
              <FormaAction className="pill" onClick={dismissImport}>
                {tr("Cancel")}
              </FormaAction>
            </div>
          </div>
        </Sheet>
      )}
      {modal && (
        <Sheet key={modal} title={modal} close={close}>
          {modal === "Settings" ? (
            <Suspense fallback={<Skeleton compact />}>
              <SettingsPanel
                preferences={preferences}
                change={changePreference}
                reset={() => {
                  setPreferences(defaults);
                  setTheme(0);
                }}
                theme={theme}
                setTheme={setTheme}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<small>{tr("Loading…")}</small>}>
              <Search
                {...{
                  clubs,
                  preferences,
                  modal,
                  trackedIds,
                  showClubInLeague,
                  track,
                  toast,
                  data,
                  setData,
                  close,
                  onGame,
                }}
              />
            </Suspense>
          )}
        </Sheet>
      )}
    </ReminderProvider>
  );
}
