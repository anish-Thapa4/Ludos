// Keep page selections across lazy page unmounts. Back and regular links
// clear transient controls while preserving the last tab per competition.
import { useState, useEffect } from "react";
import { recordPage } from "../utils/appEvents.js";
import { Page } from "../data/routes.mjs";
import { scrollToTop } from "../utils/football.js";
import { current, yearsFor } from "../data/season.js";
import { useRemembered } from "../utils/useRemembered.js";
import { useRouter } from "../utils/useRouter.js";

/**
 * Manages client-side route state, remembered league tabs, modal/search controls, and scroll-linked chrome.
 * Resets transient UI when navigating away while keeping each competition's last selected tab.
 * @param {object} preferences
 * @param {number} [primaryLeague]
 * @returns {object}
 */
export function useNavigation(preferences, primaryLeague) {
  const [wide, setWide] = useState(innerWidth >= 800);
  useEffect(() => {
    const sync = () => setWide(innerWidth >= 800);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [preview, setPreview] = useState(null);
  const [tabs, setTabs] = useRemembered(
    "leagueTabs",
    {},
    (value) =>
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.values(value).every((tab) => [0, 1, 2].includes(tab)),
  );
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState("");
  const [compact, setCompact] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [focusClub, setFocusClub] = useState(null);

  const route = useRouter(preferences, primaryLeague, () => {
    setModal("");
    setQuery("");
    setCompact(false);
  });
  const { page, navigate, year } = route;
  useEffect(() => {
    recordPage(
      {
        [Page.home]: "view_home",
        [Page.leagues]: "view_leagues",
        [Page.cups]: "view_cups",
        [Page.stats]: "view_stats",
        [Page.myClubs]: "view_my_clubs",
        [Page.learn]: "view_learn",
        [Page.about]: "view_about",
      }[page],
    );
  }, [page]);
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
  useEffect(() => {
    if (page !== Page.home) setPreview(null);
  }, [page]);
  const setSeason = (year) => navigate(page, { year });
  function showStats(id) {
    setCompact(false);
    navigate(Page.stats, { club: id });
    scrollToTop();
  }

  function close() {
    setModal("");
  }
  function openTab(id, tab) {
    setTabs((previous) => ({ ...previous, [id]: tab }));
  }
  useEffect(() => {
    function search(event) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      event.preventDefault();
      const input = document.querySelector(".club-dialog input");
      if (input) {
        input.select();
        return;
      }
      if (document.querySelector("dialog[open]") && !modal) return;

      setModal("Search clubs");
    }
    window.addEventListener("keydown", search);
    return () => window.removeEventListener("keydown", search);
  }, [modal]);
  /**
   * Switches to the league table for a club and highlights that club once the view mounts.
   * @param {number} leagueIndex
   * @param {string} clubId
   */
  function showClubInLeague(leagueIndex, clubId) {
    navigate(Page.leagues, { id: leagueIndex, year: current });
    setQuery("");
    close();
    openTab(leagueIndex, 0);
    setFocusClub(clubId);
  }
  useEffect(() => {
    let last = 0;
    let keyboard = false;
    const desktop = matchMedia("(min-width: 800px) and (pointer: fine)");
    function expandNavigation() {
      setCompact(false);
    }
    desktop.addEventListener("change", expandNavigation);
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
      const y = scrollY;
      if (Math.abs(y - last) > 5 || y < 60) {
        setCompact(desktop.matches && !keyboard && y > 90 && y > last);
        last = y;
      }
      setShowTop(y > Math.min(240, innerHeight * 0.25));
    }
    window.addEventListener("scroll", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      desktop.removeEventListener("change", expandNavigation);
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

  return {
    route,
    wide,
    preview,
    setPreview,
    tabs,
    openTab,
    query,
    setQuery,
    modal,
    setModal,
    compact,
    setCompact,
    showTop,
    focusClub,
    setFocusClub,
    statsSection,
    setStatsSection,
    setSeason,
    showStats,
    close,
    showClubInLeague,
    select,
  };
}
