import { accents, designs, fonts } from "./utils/appearance.js";
import { pages, clubPath } from "./data/routes.mjs";
import {
  Badge,
  Loading,
  Notice,
  Action as FormaAction,
} from "@anish-thapa4/forma";
import { LudosFooter } from "./components/LudosFooter.jsx";
import { apply } from "@anish-thapa4/forma";
import { read, save } from "./utils/storage.js";
import { useRemembered } from "./utils/useRemembered.js";
import { useLayoutEffect } from "react";
import { scrollBehavior } from "./utils/motion.js";
import { Home } from "./pages/Home.jsx";
import { About } from "./pages/About.jsx";
import { UpdateStatus } from "./components/UpdateStatus.jsx";
import {
  competitionNames,
  matchesSearch,
  scrollToTop,
} from "./utils/football.js";

import { initial, update, prepareCompetition } from "./data/feeds.js";
import { useRouter } from "./utils/useRouter.js";
import { ArrowUp } from "lucide-react";
import { useState, useEffect } from "react";
import { SearchBox } from "./components/SearchBox.jsx";
import { Sheet } from "./components/Sheet.jsx";
import { PickerOption } from "./components/PickerOption.jsx";
import { SettingsPanel } from "./components/SettingsPanel.jsx";
import { Learn } from "./pages/Learn.jsx";
import { Stats } from "./pages/Stats.jsx";
import { Navigation } from "./components/Navigation.jsx";
import { Leagues } from "./pages/Leagues.jsx";
import { Cups } from "./pages/Cups.jsx";

import { useClubChanges } from "./utils/useClubChanges.js";
import { ReminderProvider } from "./components/Reminder.jsx";
import { MyClubs } from "./pages/MyClubs.jsx";

const defaults = {
  name: "",
  design: "Classic",
  accent: "purple",
  hour12: false,
  dense: false,
  still: false,
  startLeague: "last",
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
import { current, useArchive, yearsFor } from "./data/season.js";
import { codes, leagues } from "./data/competitions.mjs";
import { SeasonLinks, SeasonPicker, Share } from "./components/Season.jsx";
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
  const {
    page,
    league,
    cup,
    year,
    path,
    club: statsClub,
    navigate,
  } = useRouter(preferences, () => {
    setModal("");
    setQuery("");
    setCompact(false);
  });
  const changes = useClubChanges(data, trackedIds, page === 4);
  const clubs = Object.groupBy(
    leagues.flatMap((leagueIndex) =>
      data[leagueIndex].table.map((team) => ({ ...team, leagueIndex })),
    ),
    (team) => team.id,
  );

  const statsId =
    statsClub ??
    (trackedIds.find((id) => clubs[id]) || data[league].table[0].id);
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
    updated = data[competitionIndex].updated,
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
  function track(id) {
    const next = trackedIds.includes(id)
      ? trackedIds.filter((x) => x !== id)
      : [...trackedIds, id];
    setTrackedIds(next);
    save("trackedClubs", next);
  }
  function showClubInLeague(leagueIndex, clubId) {
    navigate(0, { id: leagueIndex, year: current });
    setQuery("");
    close();
    setTabs((previous) => ({ ...previous, [leagueIndex]: 0 }));
    requestAnimationFrame(() =>
      document.getElementById("standing-" + clubId)?.scrollIntoView({
        block: "center",
        behavior: scrollBehavior(),
      }),
    );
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
                hour12={preferences.hour12}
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
        <div key={page} className="page-content">
          {page === 6 && (
            <Home
              hour12={preferences.hour12}
              openTab={(id, tab) => setTabs((old) => ({ ...old, [id]: tab }))}
              {...{ data, league, trackedIds, track }}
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
                <Loading label="Loading season…" />
              )}
            </div>
          )}
          {page === 0 && competition && (
            <Leagues
              hour12={preferences.hour12}
              picker={picker}
              showStats={historical ? null : showStats}
              track={track}
              visibleRows={preferences.visibleRows}
              trackedIds={trackedIds}
              league={league}
              select={select}
              competition={competition}
              tab={historical && tabs[league] === 2 ? 0 : (tabs[league] ?? 0)}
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
              trackedIds={trackedIds}
              hour12={preferences.hour12}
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
              hour12={preferences.hour12}
              changes={changes}
              name={preferences.name}
              clubs={clubs}
              trackedIds={trackedIds}
              data={data}
              track={track}
              openPicker={() => setModal("Track a club")}
              onLeagueSelect={showClubInLeague}
            />
          )}
        </div>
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
        hour12={preferences.hour12}
      />
      {top && (
        <FormaAction className="on pill top" onClick={scrollToTop}>
          <ArrowUp size={16} />
          Top
        </FormaAction>
      )}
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
                autoFocus={modal === "Search clubs"}
                query={clubSearch}
                onChange={setClubSearch}
                label="Find a club"
              />
              <div className="club-results" key={clubSearch}>
                {Object.values(clubs)
                  .map((a) => a[0])
                  .filter((team) => matchesSearch(team, clubSearch))
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((team) => (
                    <PickerOption
                      key={team.id}
                      team={team}
                      title={team.name}
                      sub={
                        modal === "Search clubs"
                          ? competitionNames[team.leagueIndex]
                          : undefined
                      }
                      selected={
                        modal === "Track a club" && trackedIds.includes(team.id)
                      }
                      click={() =>
                        modal === "Search clubs"
                          ? showClubInLeague(team.leagueIndex, team.id)
                          : track(team.id)
                      }
                    />
                  ))}
                <p className="p-5">No matching clubs.</p>
              </div>
            </>
          )}
        </Sheet>
      )}
    </ReminderProvider>
  );
}
