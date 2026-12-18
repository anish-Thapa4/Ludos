import { Action as FormaAction } from "@anish-thapa4/forma";
import { LudosFooter } from "./components/LudosFooter.jsx";
import { apply } from "@anish-thapa4/forma";
import { read, save } from "./utils/storage.js";
import { useRemembered } from "./utils/useRemembered.js";
import { useLayoutEffect } from "react";
import { scrollBehavior } from "./utils/motion.js";
import { About } from "./pages/About.jsx";
import { UpdateStatus } from "./components/UpdateStatus.jsx";
import {
  competitionNames,
  matchesSearch,
  scrollToTop,
} from "./utils/football.js";

import { initial, update, prepareCompetition } from "./data/feeds.js";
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
  startPage: "last",
  visibleRows: 10,
  headingFont: "Bricolage Grotesque",
  bodyFont: "Instrument Sans",
};
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// Coordinates page selection, saved clubs, theme and refreshed ESPN snapshots.
export function App() {
  const [preferences, setPreferences] = useState(() => {
    const { pageSize, home, ...saved } = read("preferences") || {};
    return {
      ...defaults,
      startPage: home === 4 ? 4 : defaults.startPage,
      visibleRows: pageSize ?? defaults.visibleRows,
      ...saved,
    };
  });
  function changePreference(key, value) {
    setPreferences((previous) => ({ ...previous, [key]: value }));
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
          cache?.updated > competition?.updated ? cache : competition,
        );
      }),
    ),
    [page, navigate] = useRemembered(
      "page",
      preferences.startPage === 4 ? 4 : 0,
      (value) =>
        preferences.startPage === "last" && [0, 1, 2, 3, 4, 5].includes(value),
    ),
    [league, setLeague] = useRemembered(
      "league",
      1,
      (i) => Number.isInteger(i) && i >= 0 && i <= 4 && data[i],
    ),
    [cup, setCup] = useRemembered(
      "cup",
      9,
      (i) => Number.isInteger(i) && i >= 4 && data[i],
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
  const changes = useClubChanges(data, trackedIds, page === 4);
  const clubs = Object.groupBy(
    data
      .slice(0, 5)
      .flatMap((competition, leagueIndex) =>
        competition.table.map((team) => ({ ...team, leagueIndex })),
      ),
    (team) => team.id,
  );
  const [statsClub, setStatsClub] = useRemembered(
    "statsClub",
    null,
    (value) => Object.hasOwn(clubs, value) && clubs[value][0].id === value,
  );
  function showStats(id) {
    setStatsClub(id);
    setCompact(false);
    navigate(3);
    scrollToTop();
  }
  const competitionIndex = page === 1 ? cup : league,
    competition = data[competitionIndex],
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
    navigate(0);
    setLeague(leagueIndex);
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
            try {
              save("snapshot" + i, res);
            } catch {}
            setData((old) =>
              old.map((competition, j) =>
                i === j ? prepareCompetition(res) : competition,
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
    const sync = () => apply({ ...preferences, mode });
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
      data.some(
        (competition) =>
          competition && Date.now() - competition.updated > WEEK_MS,
      )
    )
      refresh();
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  const select = (i) => {
    if (page === 1) setCup(i);
    else {
      setLeague(i);
      setQuery("");
    }
    close();
  };
  return (
    <ReminderProvider>
      <main className={page === 2 || page === 5 ? "narrow" : ""}>
        <Navigation
          compact={compact}
          setCompact={setCompact}
          page={page}
          competitionIndex={competitionIndex}
          navigate={navigate}
          setModal={setModal}
          refresh={refresh}
          refreshing={refreshing}
        />{" "}
        <UpdateStatus
          hour12={preferences.hour12}
          updated={competition.updated}
          refreshing={refreshing}
          notice={notice}
        />
        <div key={page} className="page-content">
          {page === 5 && <About />}
          {page === 0 && (
            <Leagues
              hour12={preferences.hour12}
              showStats={showStats}
              track={track}
              visibleRows={preferences.visibleRows}
              trackedIds={trackedIds}
              league={league}
              select={select}
              data={data}
              competition={competition}
              tab={tabs[league] ?? 0}
              setTab={(tab) =>
                setTabs((previous) => ({ ...previous, [league]: tab }))
              }
              query={query}
              setQuery={setQuery}
              wide={wide}
            />
          )}
          {page === 1 && <Cups cup={cup} data={data} select={select} />}{" "}
          {page === 2 && <Learn data={data} />}
          {page === 3 && (
            <Stats
              hour12={preferences.hour12}
              data={data}
              clubs={clubs}
              setClubId={setStatsClub}
              id={
                statsClub ??
                (trackedIds.find((id) => clubs[id]) || data[league].table[0].id)
              }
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
        <LudosFooter
          navigate={navigate}
          setCompact={setCompact}
          setModal={setModal}
          updated={competition.updated}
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
                  <p className="p-5">No matching clubs.</p>
                </div>
              </>
            )}
          </Sheet>
        )}
      </main>
    </ReminderProvider>
  );
}
