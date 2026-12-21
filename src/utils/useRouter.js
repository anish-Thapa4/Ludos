import { useEffect, useLayoutEffect, useState } from "react";
import { read, save } from "./storage.js";
import { leagues, cups } from "../data/competitions.mjs";
import { initial } from "../data/feeds.js";
import { current, yearsFor } from "../data/season.js";
import { competitionMeta, pageMeta, pages, routeMap } from "../data/routes.mjs";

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
function resolve(view, route) {
  const page = route.page;
  const league = page === 0 && route.id != null ? route.id : view.league;
  const cup = page === 1 && route.id != null ? route.id : view.cup;
  const id = page === 1 ? cup : league;
  const year = route.year ?? view.year;
  return {
    page,
    league,
    cup,
    year: yearsFor(id).includes(year) ? year : current,
    club: route.club ?? view.club,
  };
}
function start(preferences) {
  const last = read("view.page");
  const page =
    preferences.startPage === "recent" ? (last ?? 6) : preferences.startPage;
  const savedLeague = read("view.league");
  const savedCup = read("view.cup");
  const club = read("view.statsClub");
  const view = {
    page: Number.isInteger(page) && pages[page] ? page : 0,
    league: leagues.includes(preferences.startLeague)
      ? preferences.startLeague
      : leagues.includes(savedLeague)
        ? savedLeague
        : 1,
    cup: cups.includes(savedCup) ? savedCup : 9,
    year: current,
    club: teams.has(club) ? club : null,
  };
  return resolve(
    view,
    pathOf(location) === "" ? view : (match(location) ?? view),
  );
}
function meta(view) {
  if (view.page < 2)
    return competitionMeta(
      view.page === 1 ? view.cup : view.league,
      view.year,
      current,
      view.page === 1,
    );
  return pageMeta(view.page, view.page === 3 ? teams.get(view.club) : null);
}
function urlFor(view) {
  return new URL(meta(view).path, root);
}

// A small History API router shared by Forma controls and regular links.
// The build writes the same paths to disk so direct visits work on GitHub Pages.
export function useRouter(preferences, onBack) {
  const [view, setView] = useState(() => start(preferences));
  const { page, league, cup, club, year } = view;
  const { path, title, description } = meta(view);
  function navigate(page, options = {}) {
    const next = resolve(view, { page, ...options });
    const url = urlFor(next);
    if (location.pathname !== url.pathname)
      history.pushState({ view: next }, "", url);
    setView(next);
  }
  useLayoutEffect(() => {
    const url = urlFor(view);
    if (location.search) url.search = location.search;
    if (location.hash) url.hash = location.hash;
    history.replaceState({ view }, "", url);
    document.title = title;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.href = new URL(path, canonical.dataset.root).href;
      for (const [selector, content] of [
        ['name="description"', description],
        ['property="og:description"', description],
        ['property="og:title"', title],
        ['property="og:url"', canonical.href],
      ]) {
        document.querySelector("meta[" + selector + "]").content = content;
      }
      document.querySelector('meta[name="robots"]').content =
        page === 4 ? "noindex,follow" : "index,follow";
    }
    save("view.page", page);
    save("view.league", league);
    save("view.cup", cup);
    if (club) save("view.statsClub", club);
  }, [view, title, description, path]);
  useEffect(() => {
    function back(event) {
      if (location.hash) return;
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
  return { ...view, year: page < 2 ? year : current, navigate, path };
}
