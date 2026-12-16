import { useRemembered } from "./utils/useRemembered.js";
import React, { useLayoutEffect } from "react";
import { usePresence, scrollBehavior } from "./utils/motion.js";
import { About } from "./pages/About.jsx";
import { UpdateStatus } from "./components/UpdateStatus.jsx";
import {
  competitionNames,
  matchesSearch,
  scrollToTop,
} from "./utils/football.js";
import { cupProgress } from "./utils/rounds.js";
import { initial, update } from "./data/feeds.js";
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

import { MyClubs } from "./pages/MyClubs.jsx";

const defaults = {
  name: "",
  design: "Classic",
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
    const { pageSize, home, ...saved } = JSON.parse(
      localStorage.getItem("ludos.preferences") || "{}",
    );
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
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      "--heading-face",
      '"' + preferences.headingFont + ' Variable"',
    );
    root.style.setProperty(
      "--body-face",
      '"' + preferences.bodyFont + ' Variable"',
    );
    root.dataset.design = preferences.design;
    root.dataset.dense = preferences.dense;
    root.dataset.still = preferences.still;
    localStorage.setItem("ludos.preferences", JSON.stringify(preferences));
  }, [preferences]);
  const [wide, setWide] = useState(innerWidth >= 800);
  useEffect(() => {
    const sync = () => setWide(innerWidth >= 800);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [data, setData] = useState(() =>
      initial.map((competition, i) => {
        const cache = JSON.parse(
          localStorage.getItem("snapshot" + i) || "null",
        );
        return cache?.updated > competition?.updated ? cache : competition;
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
    [trackedIds, setTrackedIds] = useState(() =>
      JSON.parse(localStorage.getItem("ludos.trackedClubs") || "[]"),
    ),
    [theme, setTheme] = useState(+localStorage.theme || 0),
    [compact, setCompact] = useState(false),
    [top, up] = useState(false),
    [refreshing, setRefreshing] = useState(false),
    [notice, setNotice] = useState("");
  const { present: modal, ref: shade, closing } = usePresence(activeModal);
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
  function track(id) {
    const next = trackedIds.includes(id)
      ? trackedIds.filter((x) => x !== id)
      : [...trackedIds, id];
    setTrackedIds(next);
    localStorage.setItem("ludos.trackedClubs", JSON.stringify(next));
  }
  function showClubInLeague(leagueIndex, clubId) {
    navigate(0);
    select(leagueIndex);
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
              localStorage.setItem("snapshot" + i, JSON.stringify(res));
            } catch {}
            setData((old) =>
              old.map((competition, j) => (i === j ? res : competition)),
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
  useEffect(() => {
    document.documentElement.dataset.theme = ["system", "light", "dark"][theme];
    localStorage.theme = theme;
  }, [theme]);
  useEffect(() => {
    let last = 0;
    function scroll() {
      let y = scrollY;
      if (Math.abs(y - last) > 5 || y < 60) {
        setCompact(y > 90 && y > last);
        last = y;
      }
      up(y > 450);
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
        updated={competition.updated}
        refreshing={refreshing}
        notice={notice}
      />
      <div key={page} className="page-content">
        {page === 5 && <About />}
        {page === 0 && (
          <Leagues
            showStats={showStats}
            track={track}
            visibleRows={preferences.visibleRows}
            trackedIds={trackedIds}
            league={league}
            select={select}
            setModal={setModal}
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
        {page === 1 && (
          <Cups cup={cup} competition={competition} setModal={setModal} />
        )}{" "}
        {page === 2 && <Learn data={data} />}
        {page === 3 && (
          <Stats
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
      <footer>
        Tables, cups, results and fixtures from ESPN. Refreshes weekly, whenever
        you hit Refresh, and when the page opens on stale data. Kickoffs in your
        timezone, 24-hour clock.
      </footer>
      {top && (
        <button className="on pill top" onClick={scrollToTop}>
          <ArrowUp size={16} />
          Top
        </button>
      )}
      {modal && (
        <Sheet
          key={modal}
          shade={shade}
          closing={closing}
          title={modal}
          close={close}
        >
          {modal === "Settings" ? (
            <SettingsPanel
              preferences={preferences}
              change={changePreference}
              theme={theme}
              setTheme={setTheme}
            />
          ) : modal === "Track a club" ? (
            <>
              <SearchBox
                query={clubSearch}
                onChange={setClubSearch}
                label="Find a club"
              />
              {Object.values(clubs)
                .map((a) => a[0])
                .filter((team) => matchesSearch(team, clubSearch))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((team) => (
                  <PickerOption
                    key={team.id}
                    team={team}
                    title={team.name}
                    selected={trackedIds.includes(team.id)}
                    click={() => track(team.id)}
                  />
                ))}
            </>
          ) : (
            competitionNames.map((x, i) => {
              if (!data[i] || (page === 0 ? i > 4 : i < 4)) return null;
              let leader = data[i].table?.[0],
                group =
                  page === 1 &&
                  {
                    4: "Europe",
                    5: "England",
                    9: "Germany",
                    11: "Spain",
                    13: "Italy",
                  }[i];
              return (
                <React.Fragment key={i}>
                  {group && <h4>{group}</h4>}
                  <PickerOption
                    title={
                      i === 4 && page === 1 ? "Champions League knockout" : x
                    }
                    sub={
                      page === 1
                        ? cupProgress(data[i])
                        : leader.name + " lead · " + leader.stats[8] + " pts"
                    }
                    selected={competitionIndex === i}
                    click={() => select(i)}
                  />
                </React.Fragment>
              );
            })
          )}
        </Sheet>
      )}
    </main>
  );
}
