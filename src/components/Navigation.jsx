import React from "react";
import { competitionNames, scrollToTop } from "../utils/football.js";
import {
  ListOrdered,
  Trophy,
  BookOpen,
  ChartColumn,
  Settings,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

const pages = ["Leagues", "Cups", "Learn", "Stats"],
  icons = [ListOrdered, Trophy, BookOpen, ChartColumn];
// Switches pages and exposes refresh and settings in the full navigation bar.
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
  return (
    <nav className={compact ? "mini" : ""}>
      {compact ? (
        <button onClick={() => setCompact(false)}>
          <span className="circle on">
            {React.createElement(icons[page], { size: 15 })}
          </span>
          {pages[page]}
          {page < 2 && (
            <span className="truncate">
              {" "}
              · {competitionNames[competitionIndex]}
            </span>
          )}
          <ChevronDown size={14} />
        </button>
      ) : (
        <>
          {pages.map((x, i) => (
            <button
              key={x}
              className={page === i ? "on" : ""}
              onClick={() => {
                navigate(i);
                scrollToTop();
              }}
            >
              {React.createElement(icons[i], {
                size: 15,
                className: "desktop",
              })}
              {x}
            </button>
          ))}
          <button
            aria-label="Settings"
            className="circle"
            onClick={() => setModal("Settings")}
          >
            <Settings size={17} />
          </button>
          <button aria-label="Refresh" className="circle on" onClick={refresh}>
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          </button>
        </>
      )}
    </nav>
  );
}
