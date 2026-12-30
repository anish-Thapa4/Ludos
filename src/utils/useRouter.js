// Resolve deep links before saved defaults. Keep history, canonical links and saved selections in sync.
import { tr } from "../utils/i18n.js";
import { useEffect, useLayoutEffect, useState } from "react";
import { read, save } from "./storage.js";
import { leagues, cups, domesticCup } from "../data/competitions.mjs";
import { lessonIds } from "../data/learnProgress.mjs";
import { initial } from "../data/feeds.js";
import { current, yearsFor } from "../data/season.js";
import {
  Page,
  isCompetition,
  competitionMeta,
  pageMeta,
  pages,
  cardPath,
  routeMap,
} from "../data/routes.mjs";

const teams = new Map(
  leagues.flatMap((id) => initial[id].table.map((t) => [t.id, t])),
);
const routes = routeMap(
  current,
  (id, year) => yearsFor(id).includes(year),
  teams.values(),
);
const root = new URL(document.baseURI);
function pathOf(url) {
  const path = url.pathname
    .slice(root.pathname.length)
    .replace(/index\.html$/, "");
  return !path || path.endsWith("/") || path.endsWith(".html")
    ? path
    : path + "/";
}
const match = (url) =>
  url.origin === root.origin && url.pathname.startsWith(root.pathname)
    ? routes.get(pathOf(url))
    : undefined;
/**
 * Merges a partial route descriptor into the current view state, clamping invalid years to the current season.
 * @param {object} view
 * @param {object} route
 * @returns {object}
 */
function resolve(view, route) {
  const page = route.page;
  const league =
    page === Page.leagues && route.id != null ? route.id : view.league;
  const cup = page === Page.cups && route.id != null ? route.id : view.cup;
  const id = page === Page.cups ? cup : league;
  const year = route.year ?? view.year;
  return {
    page,
    league,
    cup,
    year: yearsFor(id ?? 0).includes(year) ? year : current,
    club: route.club ?? view.club,
  };
}
/**
 * Determines the initial route by preferring deep links over saved defaults and user preferences.
 * @param {object} preferences
 * @returns {object}
 */
function start(preferences) {
  const last = read("view.page");
  const page =
    preferences.startPage === "recent"
      ? (last ?? Page.home)
      : preferences.startPage;
  const savedLeague = read("view.league");
  const savedCup = read("view.cup");
  const club = read("view.statsClub");
  const view = {
    page: Number.isInteger(page) && pages[page] ? page : Page.leagues,
    league: leagues.includes(preferences.startLeague)
      ? preferences.startLeague
      : leagues.includes(savedLeague)
        ? savedLeague
        : null,
    cup: cups.includes(savedCup) ? savedCup : null,
    year: current,
    club: teams.has(club) ? club : null,
  };
  return resolve(
    view,
    pathOf(location) === ""
      ? new URLSearchParams(location.search).has("track")
        ? { page: Page.home }
        : view
      : (match(location) ?? { page: Page.missing }),
  );
}
function meta(view) {
  if (isCompetition(view.page))
    return competitionMeta(
      view.page === Page.cups ? view.cup : view.league,
      view.year,
      current,
      view.page === Page.cups,
    );
  return pageMeta(
    view.page,
    view.page === Page.stats ? teams.get(view.club) : null,
  );
}
function urlFor(view) {
  return new URL(meta(view).path, root);
}

/**
 * Synchronizes the History API URL, canonical/OpenGraph tags, and saved view defaults with app navigation.
 * Shares the same path table used to pre-render static HTML pages for GitHub Pages.
 * @param {object} preferences
 * @param {number} [primaryLeague]
 * @param {() => void} onBack Callback run on popstate or intercepted same-origin link clicks.
 * @returns {object}
 */
export function useRouter(preferences, primaryLeague, onBack) {
  const [selection, setView] = useState(() => start(preferences));
  // Inferred competitions follow the primary club until a visitor chooses one.
  const leagueDefault = primaryLeague ?? 0;
  const view = {
    ...selection,
    league: selection.league ?? leagueDefault,
    cup: selection.cup ?? domesticCup[leagueDefault] ?? leagueDefault,
  };
  const { page, league, cup, club, year } = view;
  const { path, title: original, description } = meta(view);
  const title = original.replace(pages[page][0], tr(pages[page][0]));
  function navigate(page, options = {}) {
    const next = resolve(selection, { page, ...options });
    const url = urlFor({
      ...next,
      league: next.league ?? league,
      cup: next.cup ?? cup,
    });
    if (location.pathname !== url.pathname)
      history[history.state?.popup ? "replaceState" : "pushState"](
        { view: next },
        "",
        url,
      );
    setView(next);
  }
  useLayoutEffect(() => {
    const url = new URL(path, root);
    if (location.search) url.search = location.search;
    if (location.hash) url.hash = location.hash;
    history.replaceState({ ...history.state, view: selection }, "", url);
    document.title = title;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.href = new URL(path, canonical.dataset.root).href;
      const custom =
        (isCompetition(page) && year === current) ||
        (page === Page.stats && club);
      for (const [selector, content] of [
        [
          'property="og:image"',
          new URL(
            custom ? cardPath(path) : "ludos-preview.png",
            canonical.dataset.root,
          ).href,
        ],
        [
          'property="og:image:alt"',
          custom
            ? title
            : "Ludos — Your matchday. Football tables, fixtures and results.",
        ],
        ['name="description"', description],
        ['property="og:description"', description],
        ['property="og:title"', title],
        ['property="og:url"', canonical.href],
      ]) {
        document.querySelector("meta[" + selector + "]").content = content;
      }
      document.querySelector('meta[name="robots"]').content =
        page === Page.myClubs || page === Page.feed
          ? "noindex,follow"
          : "index,follow";
    }
    if (page !== Page.missing) save("view.page", page);
    if (page === Page.leagues && selection.league != null)
      save("view.league", league);
    if (page === Page.cups && selection.cup != null) save("view.cup", cup);
    if (club) save("view.statsClub", club);
  }, [selection, league, cup, title, description, path, page, year, club]);
  useEffect(() => {
    function back(event) {
      if (location.hash && !lessonIds.includes(location.hash.slice(1))) return;
      const route = match(location);
      setView(
        (previous) =>
          event.state?.view ??
          (route ? resolve(previous, route) : start(preferences)),
      );
      onBack();
    }
    function click(event) {
      const anchor = event.target.closest("a[href]");
      if (
        !anchor ||
        anchor.target ||
        anchor.hasAttribute("download") ||
        event.defaultPrevented ||
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const url = new URL(anchor.href);
      const route = match(url);
      if (!route || url.hash || url.search) return;
      event.preventDefault();
      navigate(route.page, route);
      onBack();
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    window.addEventListener("popstate", back);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("popstate", back);
      document.removeEventListener("click", click);
    };
  });
  return {
    ...view,
    year: isCompetition(page) ? year : current,
    navigate,
    path,
  };
}
