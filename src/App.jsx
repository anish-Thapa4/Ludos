import React from "react";
import {
  competitionNames,
  matchesSearch,
  scrollToTop,
} from "./utils/football.js";
import { cupProgress } from "./utils/rounds.js";
import { initial, local, update } from "./data/feeds.js";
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

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// Coordinates page selection, saved clubs, theme and refreshed ESPN snapshots.
export function App() {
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
    [page, navigate] = useState(0),
    [league, setLeague] = useState(1),
    [cup, setCup] = useState(9),
    [tab, setTab] = useState(0),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(""),
    [clubSearch, setClubSearch] = useState(""),
    [trackedIds, setTrackedIds] = useState(
      JSON.parse(localStorage.clubs || '["132","360","244"]'),
    ),
    [theme, setTheme] = useState(+localStorage.theme || 0),
    [compact, setCompact] = useState(false),
    [top, up] = useState(false),
    [refreshing, setRefreshing] = useState(false),
    [notice, setNotice] = useState("");
  const clubs = Object.groupBy(
    data
      .slice(0, 5)
      .flatMap((competition, leagueIndex) =>
        competition.table.map((team) => ({ ...team, leagueIndex })),
      ),
    (team) => team.id,
  );
  const competitionIndex = page === 1 ? cup : league,
    competition = data[competitionIndex],
    close = () => {
      setModal("");
      setClubSearch("");
    };
  function track(id) {
    if (id === "132") return;
    const next = trackedIds.includes(id)
      ? trackedIds.filter((x) => x !== id)
      : [...trackedIds, id];
    setTrackedIds(next);
    localStorage.clubs = JSON.stringify(next);
    if (local)
      fetch("/api/clubs", { method: "POST", body: localStorage.clubs });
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
    if (local)
      fetch("/api/clubs")
        .then((x) => x.json())
        .then(setTrackedIds);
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
      setTab(0);
    }
    close();
  };
  return (
    <main className={page > 1 ? "narrow" : ""}>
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
      <small className="updated">
        {refreshing
          ? "Refreshing…"
          : notice ||
            "Updated " +
              new Date(competition.updated)
                .toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
                .replace(",", "")}
      </small>
      {page === 0 && (
        <Leagues
          trackedIds={trackedIds}
          clubs={clubs}
          track={track}
          league={league}
          select={select}
          setModal={setModal}
          competition={competition}
          tab={tab}
          setTab={setTab}
          query={query}
          setQuery={setQuery}
          wide={wide}
        />
      )}
      {page === 1 && (
        <Cups cup={cup} competition={competition} setModal={setModal} />
      )}{" "}
      {page === 2 && <Learn data={data} />}
      {page === 3 && <Stats clubs={clubs} />}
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
        <Sheet title={modal} close={close}>
          {modal === "Settings" ? (
            <SettingsPanel theme={theme} setTheme={setTheme} />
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
