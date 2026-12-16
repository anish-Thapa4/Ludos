import { useIndicator } from "../utils/motion.js";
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
import { competitionNames, scrollToTop } from "../utils/football.js";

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
  const group = useIndicator(compact ? null : page);
  const CurrentIcon = icons[page];
  function visit(index) {
    navigate(index);
    setCompact(false);
    scrollToTop();
  }
  return (
    <>
      <header className="masthead">
        <button
          className="flex items-center gap-2 font-display text-[25px] font-bold tracking-tight"
          aria-label="About Ludos"
          onClick={() => visit(5)}
        >
          <img src="./football.svg" width="38" height="38" alt="" />
          Ludos
        </button>
        <div className="tools" role="group" aria-label="Tools">
          <button
            className={page === 2 ? "on" : ""}
            title="Learn"
            aria-label="Learn"
            onClick={() => visit(2)}
          >
            <BookOpen size={17} />
          </button>
          <button
            title="Settings"
            aria-label="Settings"
            onClick={() => setModal("Settings")}
          >
            <Settings size={17} />
          </button>
          <button
            title="Refresh"
            aria-label="Refresh"
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </header>
      <nav ref={group} aria-label="Pages" className={compact ? "mini" : ""}>
        {compact ? (
          <button onClick={() => setCompact(false)}>
            <span className="circle on">
              <CurrentIcon size={15} />
            </span>
            {pages[page]}
            {page < 2 && (
              <span title={competitionNames[competitionIndex]}>
                · {shortNames[competitionIndex]}
              </span>
            )}
            <ChevronDown size={14} />
          </button>
        ) : (
          [4, 0, 1, 3].map((index) => {
            const Icon = icons[index];
            return (
              <button
                key={index}
                aria-current={page === index ? "page" : undefined}
                className={page === index ? "on" : ""}
                onClick={() => visit(index)}
              >
                {page === index && (
                  <span className="indicator" aria-hidden="true" />
                )}
                <Icon className="desktop" size={15} />
                {pages[index]}
              </button>
            );
          })
        )}
      </nav>
    </>
  );
}
