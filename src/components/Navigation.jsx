import { Action as FormaAction } from "@anish-thapa4/forma";
import { Navigation as FormaNavigation } from "@anish-thapa4/forma";
import {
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
];
const pages = ["Leagues", "Cups", "Learn", "Stats", "My Clubs", "About"];
const icons = [ListOrdered, Trophy, BookOpen, ChartColumn, Star, Info];

// The brand and utility buttons sit outside the sticky page switcher.
export function Navigation({
  compact,
  setCompact,
  page,
  competitionIndex,
  navigate,
  setModal,
  refresh,
  refreshing,
}) {
  const order = [4, 0, 1, 3];
  const CurrentIcon = icons[page];
  function visit(index) {
    navigate(index);
    setCompact(false);
    scrollToTop();
  }
  return (
    <>
      <header className="masthead">
        <FormaAction
          className="flex items-center gap-2 font-display text-[25px] font-bold tracking-tight"
          aria-label="About Ludos"
          onClick={() => visit(5)}
        >
          <img src="./football.svg" width="38" height="38" alt="" />
          Ludos
        </FormaAction>
        <div className="tools" role="group" aria-label="Tools">
          <FormaAction
            className={page === 2 ? "on" : ""}
            aria-label="Learn"
            onClick={() => visit(2)}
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
            {page < 2 && <span>· {shortNames[competitionIndex]}</span>}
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
            return <Icon key={i} size={15} className="desktop" />;
          })}
        />
      )}
    </>
  );
}
