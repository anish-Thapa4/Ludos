import { tr } from "../utils/i18n.js";
import {
  Action as FormaAction,
  Navigation as FormaNavigation,
} from "@anish-thapa4/forma";
import {
  House,
  Search,
  ArrowUpRight,
  Info,
  ListOrdered,
  Trophy,
  BookOpen,
  ChartColumn,
  Settings,
  RefreshCw,
  ChevronDown,
  Star,
} from "lucide-react";
import { Page, isCompetition, pages as routes } from "../data/routes.mjs";
import { scrollToTop } from "../utils/football.js";
import { shortNames } from "../data/competitions.mjs";

const icons = [ListOrdered, Trophy, BookOpen, ChartColumn, Star, Info, House];

/**
 * Masthead and primary page switcher, collapsing to a compact pill bar when scrolled down on pointer devices.
 * Brand and utility actions stay outside the page switcher.
 * @param props
 */
export function Navigation({
  count,
  compact,
  setCompact,
  page,
  competitionIndex,
  navigate,
  setModal,
  refresh,
  refreshing,
}) {
  const pages = routes.map(([label]) => tr(label));
  const order = [Page.home, Page.myClubs, Page.leagues, Page.cups];
  const badge = count > 0 && (
    <span key={count} className="nav-count" aria-hidden="true">
      {count}
    </span>
  );
  const CurrentIcon = icons[page] ?? Info;
  function visit(index) {
    navigate(index);
    setCompact(false);
    scrollToTop();
  }
  return (
    <>
      <header className="masthead">
        <div className="brand-copy">
          <a className="brand-home font-display" href="./about/">
            <img src="./football.svg" width="38" height="38" alt="" />
            <span className="leading-none">
              Ludos
              <span className="about-action flex items-center gap-0.5 text-xs font-semibold tracking-normal text-muted underline underline-offset-2">
                {tr("About")} <ArrowUpRight size={12} />
              </span>
            </span>
          </a>
        </div>
        <div className="tools" role="group" aria-label={tr("Tools")}>
          <FormaAction
            aria-label={tr("Search clubs")}
            aria-keyshortcuts="Meta+k Control+k"
            onClick={() => setModal("Search clubs")}
          >
            <Search size={17} />
          </FormaAction>
          <FormaAction
            aria-label={tr("Settings")}
            onClick={() => setModal("Settings")}
          >
            <Settings size={17} />
          </FormaAction>
          <FormaAction
            data-refresh=""
            aria-label={tr("Refresh")}
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </FormaAction>
        </div>
      </header>
      {compact ? (
        <nav className="mini" aria-label={tr("Pages")}>
          <FormaAction tooltip={pages[page]} onClick={() => setCompact(false)}>
            <span className="circle on">
              <CurrentIcon size={15} />
            </span>
            {pages[page]}
            {page === Page.myClubs && badge}
            {isCompetition(page) && (
              <span className="mini-competition">
                · {shortNames[competitionIndex]}
              </span>
            )}
            <ChevronDown size={14} />
          </FormaAction>
        </nav>
      ) : (
        <FormaNavigation
          shortTooltip
          label={tr("Pages")}
          values={order.map((i) => pages[i])}
          value={pages[page]}
          onChange={(name) => visit(pages.indexOf(name))}
          icons={order.map((i) => {
            const Icon = icons[i];
            return (
              <span
                key={i}
                className={
                  "nav-icon nav-" + routes[i][0].split(" ")[0].toLowerCase()
                }
              >
                <Icon size={17} />
                {i === Page.myClubs && badge}
              </span>
            );
          })}
        />
      )}
    </>
  );
}
