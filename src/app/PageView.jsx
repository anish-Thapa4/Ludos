// Home and Stats can use directory previews while schedules load.
// Keep the remaining pages behind the full schedule or archive check.
import { lazy, Suspense } from "react";
import { Notice } from "@anish-thapa4/forma";
import { Page, pages } from "../data/routes.mjs";
import { current } from "../data/season.js";
import { SeasonPicker } from "../components/Season.jsx";
import { tr } from "../utils/i18n.js";
import { Skeleton } from "../components/Skeleton.jsx";
const International = lazy(() => import("../pages/International.jsx"));
const Feed = lazy(() => import("../pages/Feed.jsx"));
const Planner = lazy(() => import("../pages/Planner.jsx"));
const Sources = lazy(() => import("../pages/Sources.jsx"));
const MyClubs = lazy(() =>
  import("../pages/MyClubs.jsx").then((m) => ({ default: m.MyClubs })),
);
const Stats = lazy(() =>
  import("../pages/Stats.jsx").then((m) => ({ default: m.Stats })),
);
const Cups = lazy(() =>
  import("../pages/Cups.jsx").then((m) => ({ default: m.Cups })),
);
const Learn = lazy(() =>
  import("../pages/Learn.jsx").then((m) => ({ default: m.Learn })),
);
const About = lazy(() =>
  import("../pages/About.jsx").then((m) => ({ default: m.About })),
);
const Leagues = lazy(() =>
  import("../pages/Leagues.jsx").then((m) => ({ default: m.Leagues })),
);
const Home = lazy(() =>
  import("../pages/Home.jsx").then((m) => ({ default: m.Home })),
);

/**
 * Renders the active route inside a Suspense boundary, showing schedule errors and skeletons when needed.
 * Home and Stats render immediately with directory previews while full schedules load.
 * @param {object} props
 */
export function PageView(props) {
  const {
    needs,
    navigation: {
      route: { page },
    },
  } = props;
  return (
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
        {needs.loading &&
        page !== Page.home &&
        page !== Page.myClubs &&
        page !== Page.stats ? (
          <Skeleton page={page} label={tr("Loading matches…")} />
        ) : (
          <SelectedPage {...props} />
        )}{" "}
      </Suspense>
    </div>
  );
}

/**
 * Dispatches the current route to its lazy-loaded page component or archive loading/error fallback.
 * @param {object} props
 */
function SelectedPage({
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
}) {
  const {
    route,
    preview,
    setPreview,
    openTab,
    setModal,
    showClubInLeague,
    statsSection,
    setStatsSection,
    query,
    setQuery,
    focusClub,
    setFocusClub,
    select,
    tabs,
    wide,
    showStats,
    setSeason,
  } = navigation;
  const { page, league, cup, year, navigate } = route;
  const { trackedIds, saved, clubs, choosePrimary, dismiss } = tracking;
  const { active, refreshing, notice } = live;
  if (page === Page.international) return <International hour12={hour12} />;
  if (page === Page.home)
    return (
      <Home
        wide={wide}
        preferences={preferences}
        loading={needs.loading}
        preview={preview}
        select={setPreview}
        clubSearchOrder={preferences.clubSearchOrder}
        hour12={hour12}
        openTab={openTab}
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
    );
  if (page === Page.planner)
    return (
      <Planner
        data={data}
        saved={saved}
        hour12={hour12}
        wide={wide}
        now={live.now}
      />
    );
  if (page === Page.feed)
    return (
      <Feed
        clubs={clubs}
        teams={saved.map((id) => clubs[id]?.[0]).filter(Boolean)}
      />
    );
  if (page === Page.missing)
    return (
      <section className="card p-5 text-center">
        <h1>404 · Page not found</h1>
        <a href="./">Return home</a>
      </section>
    );
  if (page === Page.sources) return <Sources />;
  if (page === Page.about) return <About />;
  if (page === Page.learn) return <Learn data={data} />;
  if (page === Page.stats)
    return (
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
    );
  if (page === Page.myClubs)
    return (
      <MyClubs
        wide={wide}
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
    );
  const historical = year !== current;
  const competition = historical ? archive.feed : data[competitionIndex];
  if (!competition)
    return (
      <div role="status" className="card p-5">
        {archive.error ? (
          <Notice title="Couldn’t load this season.">
            {" "}
            <button className="underline" onClick={archive.retry}>
              {tr("Retry")}
            </button>{" "}
            ·{" "}
            <button className="underline" onClick={() => setSeason(current)}>
              {tr("Current season")}
            </button>
          </Notice>
        ) : (
          <Skeleton page={page} label={tr("Loading season…")} />
        )}
      </div>
    );
  const picker = (
    <SeasonPicker
      id={competitionIndex}
      year={year}
      change={(next) => {
        setQuery("");
        setSeason(next);
      }}
    />
  );
  if (page === Page.cups)
    return (
      <Cups
        cup={cup}
        competition={competition}
        picker={picker}
        select={select}
      />
    );
  return (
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
      tab={historical && tabs[league] === 2 ? 0 : (tabs[league] ?? 0)}
      setTab={(tab) => openTab(league, tab)}
      query={query}
      setQuery={setQuery}
      wide={wide}
    />
  );
}
