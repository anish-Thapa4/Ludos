import { CupProvider } from "./components/ClubCups.jsx";
import { accents, designs, fonts } from "./utils/appearance.js";
import { pages, clubPath } from "./data/routes.mjs";
import {
  apply,
  Badge,
  Notice,
  Action as FormaAction,
} from "@anish-thapa4/forma";
import { LudosFooter } from "./components/LudosFooter.jsx";
import { read, save } from "./utils/storage.js";
import { useRemembered } from "./utils/useRemembered.js";
import {
  useState,
  useEffect,
  Fragment,
  Suspense,
  lazy,
  useCallback,
  useMemo,
  useLayoutEffect,
} from "react";
import { clubIndex, clubGroups, coverage } from "./utils/clubs.js";
import { Skeleton } from "./components/Skeleton.jsx";
import { Toast } from "./components/Toast.jsx";

import { UpdateStatus } from "./components/UpdateStatus.jsx";
import { competitionNames, scrollToTop } from "./utils/football.js";

import { initial, update, prepareCompetition } from "./data/feeds.js";
import { useRouter } from "./utils/useRouter.js";
import { ArrowUp } from "lucide-react";
import { SearchBox } from "./components/SearchBox.jsx";
import { Sheet } from "./components/Sheet.jsx";
import { PickerOption } from "./components/PickerOption.jsx";
import { SettingsPanel } from "./components/SettingsPanel.jsx";

import { Navigation } from "./components/Navigation.jsx";

import { useClubChanges } from "./utils/useClubChanges.js";
import { ReminderProvider } from "./components/Reminder.jsx";

import { current, useArchive, yearsFor } from "./data/season.js";
import { codes } from "./data/competitions.mjs";
import { SeasonLinks, SeasonPicker, Share } from "./components/Season.jsx";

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
const defaults = {
  name: "",
  design: "Classic",
  accent: "purple",
  hour12: "auto",
  dense: false,
  still: false,
  startLeague: "last",
  clubSearchOrder: "popular",
  minutes: 15,
  matchdays: 3,
  fixturesFirst: false,
  autoRefresh: true,
  showForm: true,
  showZones: true,
  collapse: true,
  startPage: 6,
  visibleRows: 10,
  headingFont: "Bricolage Grotesque",
  bodyFont: "Instrument Sans",
};
const DAY_MS = 24 * 60 * 60 * 1000;
// Coordinates page selection, saved clubs, theme and refreshed ESPN snapshots.
export function App() {
  const [preferences, setPreferences] = useState(() => {
    const { pageSize, home, ...saved } = read("preferences") || {};
    return {
      ...defaults,
      visibleRows: pageSize ?? defaults.visibleRows,
      ...saved,
      startPage:
        saved.startPage === "last"
          ? 6
          : (saved.startPage ?? (home === 4 ? 4 : 6)),
      accent: Object.hasOwn(accents, saved.accent)
        ? saved.accent
        : defaults.accent,
      design: designs.some(([name]) => name === saved.design)
        ? saved.design
        : defaults.design,
      headingFont: fonts.headingFont.includes(saved.headingFont)
        ? saved.headingFont
        : defaults.headingFont,
      bodyFont: fonts.bodyFont.includes(saved.bodyFont)
        ? saved.bodyFont
        : defaults.bodyFont,
    };
  });
  function changePreference(key, value) {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "bodyFont" && value === "Gamja Flower"
        ? { headingFont: "Gaegu" }
        : {}),
    }));
  }
  const [wide, setWide] = useState(innerWidth >= 800);
  useEffect(() => {
    const sync = () => setWide(innerWidth >= 800);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [data, setData] = useState(() =>
      initial.map((competition, i) => {
        const cache = read("snapshot" + i);
        return prepareCompetition(
          cache?.year === competition.year &&
            cache.updated > competition.updated
            ? cache
            : competition,
          codes[i],
        );
      }),
    ),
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
    [clubSearch, setClubSearch] = useState(""),
    [trackedIds, setTrackedIds] = useState(() => read("trackedClubs") || []),
    [theme, setTheme] = useState(+read("theme") || 0),
    [compact, setCompact] = useState(false),
    [top, up] = useState(false),
    [refreshing, setRefreshing] = useState(false),
    [notice, setNotice] = useState("");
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
  const changes = useClubChanges(data, trackedIds, page === 4 || page === 6);
  const statsId = clubs[statsClub]
    ? statsClub
    : (primaryId ?? data[league].table[0].id);
  const setSeason = (year) => navigate(page, { year });
  function showStats(id) {
    setCompact(false);
    navigate(3, { club: id });
    scrollToTop();
  }
  const competitionIndex = page === 1 ? cup : league,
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
    updated = [3, 4, 6].includes(page)
      ? Math.min(...data.map((feed) => feed.updated))
      : data[competitionIndex].updated,
    close = () => {
      setModal("");
    };
  useEffect(() => {
    if (!modal) setClubSearch("");
  }, [modal]);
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
      setClubSearch("");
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
    save("onboarded", true);
    // Removing the default club on Stats should keep its profile on screen.
    if (page === 3 && !statsClub && remove && statsId === id)
      navigate(3, { club: id });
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
            navigate(4);
            setCompact(false);
            scrollToTop();
          },
    });
  }
  const toast = feedback && (
    <Toast key={feedback.message} notice={feedback} dismiss={dismiss} />
  );
  function showClubInLeague(leagueIndex, clubId) {
    navigate(0, { id: leagueIndex, year: current });
    setQuery("");
    close();
    setTabs((previous) => ({ ...previous, [leagueIndex]: 0 }));
    setFocusClub(clubId);
  }
  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    let failed = false;
    let jobs = data
      .map((competition, i) => (competition ? i : null))
      .filter((i) => i != null);
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (jobs.length) {
          let i = jobs.shift();
          try {
            let res = await update(i);
            if (res.year !== current)
              throw Error("New season requires a site refresh");
            try {
              save("snapshot" + i, res);
            } catch {}
            setData((old) =>
              old.map((competition, j) =>
                i === j ? prepareCompetition(res, codes[i]) : competition,
              ),
            );
          } catch {
            failed = true;
          }
        }
      }),
    );
    setRefreshing(false);
    setNotice(failed ? "Some feeds unavailable. Kept saved data." : "Updated");
    setTimeout(() => setNotice(""), 5000);
  }
  useLayoutEffect(() => {
    const mode = ["system", "light", "dark"][theme];
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.dense = preferences.dense;
    root.dataset.form = preferences.showForm;
    root.dataset.zones = preferences.showZones;
    root.dataset.fixturesFirst = preferences.fixturesFirst;
    const sync = () => {
      apply({ ...preferences, mode });
      // Forma appends "Variable" to its bundled faces. These are static fonts.
      if (preferences.bodyFont === "Gamja Flower")
        root.style.setProperty("--body-face", '"Gamja Flower", sans-serif');
      if (preferences.headingFont === "Gaegu")
        root.style.setProperty("--heading-face", '"Gaegu", sans-serif');
    };
    sync();
    const system = matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, [theme, preferences]);
  useEffect(() => save("preferences", preferences), [preferences]);
  useEffect(() => save("theme", theme), [theme]);
  useEffect(() => {
    let last = 0;
    function scroll() {
      let y = scrollY;
      if (Math.abs(y - last) > 5 || y < 60) {
        setCompact(y > 90 && y > last);
        last = y;
      }
      up(y > Math.min(240, innerHeight * 0.25));
    }
    window.addEventListener("scroll", scroll);
    if (
      preferences.autoRefresh &&
      data.some(
        (competition) =>
          competition && Date.now() - competition.updated > DAY_MS,
      )
    )
      refresh();
    return () => window.removeEventListener("scroll", scroll);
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
      minutes={preferences.minutes}
      matchdays={preferences.matchdays}
    >
      <main className={page === 2 || page === 5 ? "narrow" : ""}>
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
        {page !== 6 && (
          <div className="status-bar">
            <div className="page-label">
              <Badge>{pages[page][0]}</Badge>
            </div>
            {page === 5 || page === 2 ? (
              <span className="grow border-b border-line" />
            ) : (
              <UpdateStatus
                hour12={hour12}
                updated={updated}
                refreshing={refreshing}
                notice={notice}
                archive={historical ? year : null}
              />
            )}
            {page !== 4 && (
              <Share
                key={path}
                path={page === 3 ? clubPath(clubs[statsId][0]) : path}
              />
            )}
          </div>
        )}
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {pages[page][0]} {page < 2 ? competitionNames[competitionIndex] : ""}
        </span>
        <CupProvider data={data}>
          <div key={page} className="page-content">
            <Suspense
              fallback={
                <Skeleton page={page} label={"Loading " + pages[page][0]} />
              }
            >
              {page === 6 && (
                <Home
                  clubSearchOrder={preferences.clubSearchOrder}
                  hour12={hour12}
                  openTab={(id, tab) =>
                    setTabs((old) => ({ ...old, [id]: tab }))
                  }
                  name={preferences.name}
                  trackedIds={saved}
                  openPicker={() => setModal("Track a club")}
                  {...{
                    data,
                    league,
                    track,
                    clubs,
                    changes,
                    refreshing,
                    notice,
                    dismiss,
                  }}
                />
              )}
              {page === 5 && <About />}
              {page < 2 && !competition && (
                <div role="status" className="card p-5">
                  {archive.error ? (
                    <Notice title="Couldn’t load this season.">
                      {" "}
                      <button className="underline" onClick={archive.retry}>
                        Retry
                      </button>{" "}
                      ·{" "}
                      <button
                        className="underline"
                        onClick={() => setSeason(current)}
                      >
                        Current season
                      </button>
                    </Notice>
                  ) : (
                    <Skeleton page={page} label="Loading season…" />
                  )}
                </div>
              )}
              {page === 0 && competition && (
                <Leagues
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
                    historical && tabs[league] === 2 ? 0 : (tabs[league] ?? 0)
                  }
                  setTab={(tab) =>
                    setTabs((previous) => ({ ...previous, [league]: tab }))
                  }
                  query={query}
                  setQuery={setQuery}
                  wide={wide}
                />
              )}
              {page === 1 && competition && (
                <Cups
                  cup={cup}
                  competition={competition}
                  picker={picker}
                  select={select}
                />
              )}{" "}
              {page === 2 && <Learn data={data} />}
              {page === 3 && (
                <Stats
                  clubSearchOrder={preferences.clubSearchOrder}
                  trackedIds={trackedIds}
                  hour12={hour12}
                  data={data}
                  clubs={clubs}
                  setClubId={(club) => navigate(3, { club })}
                  id={statsId}
                  track={track}
                  tracked={trackedIds.includes(statsId)}
                />
              )}
              {page === 4 && (
                <MyClubs
                  clubSearchOrder={preferences.clubSearchOrder}
                  hour12={hour12}
                  changes={changes}
                  choosePrimary={choosePrimary}
                  name={preferences.name}
                  clubs={clubs}
                  trackedIds={saved}
                  data={data}
                  track={track}
                  openPicker={() => setModal("Track a club")}
                  onLeagueSelect={showClubInLeague}
                />
              )}
            </Suspense>
          </div>
        </CupProvider>
        {page < 2 && (
          <SeasonLinks
            id={competitionIndex}
            year={year}
            knockout={page === 1}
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
      {modal !== "Track a club" && toast}
      {modal && (
        <Sheet key={modal} title={modal} close={close}>
          {modal === "Settings" ? (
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
          ) : (
            <>
              <SearchBox
                autoFocus
                query={clubSearch}
                onChange={setClubSearch}
                label="Find a club"
              />
              <div className="club-results" key={clubSearch}>
                {clubGroups(clubs, clubSearch, preferences.clubSearchOrder).map(
                  ([label, teams]) => (
                    <Fragment key={label}>
                      <h4>{label}</h4>
                      {teams.map((team) => (
                        <PickerOption
                          key={team.id}
                          team={team}
                          title={team.name}
                          sub={coverage(team)}
                          tracking={modal === "Track a club"}
                          selected={
                            modal === "Track a club" &&
                            trackedIds.includes(team.id)
                          }
                          click={() =>
                            modal === "Search clubs"
                              ? showClubInLeague(team.leagueIndex, team.id)
                              : track(team.id)
                          }
                        />
                      ))}
                    </Fragment>
                  ),
                )}
                <p className="p-5">No matching clubs.</p>
              </div>
              {modal === "Track a club" && toast}
            </>
          )}
        </Sheet>
      )}
    </ReminderProvider>
  );
}
