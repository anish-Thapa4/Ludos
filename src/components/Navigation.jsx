import { Action as FormaAction } from "@anish-thapa4/forma";
import { Navigation as FormaNavigation } from "@anish-thapa4/forma";
import {
  House,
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

const shortNames = [
  "PL",
  "Bundesliga",
  "La Liga",
  "Serie A",
  "UCL",
  "FA Cup",
  "EFL Cup",
  "Emirates",
  "FA Shield",
  "DFB-Pokal",
  "Supercup DE",
  "Copa del Rey",
  "Supercopa ES",
  "Coppa Italia",
  "Supercoppa IT",
  "Ligue 1",
  "UEL",
  "UECL",
  "Coupe de France",
  "Trophée FR",
];
const pages = routes.map(([label]) => label);
const icons = [ListOrdered, Trophy, BookOpen, ChartColumn, Star, Info, House];

// The brand and utility buttons sit outside the sticky page switcher.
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
  const order = [Page.home, Page.myClubs, Page.leagues, Page.cups, Page.stats];
  const badge = count > 0 && (
    <span key={count} className="nav-count" aria-hidden="true">
      {count}
    </span>
  );
  const CurrentIcon = icons[page];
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
              <button
                type="button"
                className="about-action flex items-center gap-0.5 text-xs font-semibold tracking-normal text-muted underline underline-offset-2"
              >
                About <ArrowUpRight size={12} />
              </button>
            </span>
          </a>
        </div>
        <div className="tools" role="group" aria-label="Tools">
          <FormaAction
            className={page === Page.learn ? "on" : ""}
            aria-label="Learn"
            onClick={() => visit(Page.learn)}
          >
            <BookOpen size={17} />
          </FormaAction>
          <FormaAction
            aria-label="Settings"
            onClick={() => setModal("Settings")}
          >
            <Settings size={17} />
          </FormaAction>
          <FormaAction
            aria-label="Refresh"
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </FormaAction>
        </div>
      </header>
      {compact ? (
        <nav className="mini" aria-label="Pages">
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
          label="Pages"
          values={order.map((i) => pages[i])}
          value={pages[page]}
          onChange={(name) => visit(pages.indexOf(name))}
          icons={order.map((i) => {
            const Icon = icons[i];
            return (
              <span
                key={i}
                className={
                  "nav-icon nav-" + pages[i].split(" ")[0].toLowerCase()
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
