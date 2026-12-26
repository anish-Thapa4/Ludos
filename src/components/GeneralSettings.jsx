// Startup choices, table preferences and the non-destructive settings reset.
import { tr } from "../utils/i18n.js";
import { Page } from "../data/routes.mjs";
import { Action as FormaAction, Toggle } from "@anish-thapa4/forma";
import { Tabs } from "./Tabs.jsx";
import { Dropdown as Picker } from "./Dropdown.jsx";
import { leagueOptions } from "../data/competitions.mjs";

const sizes = [0, 5, 10, 15];
/**
 * Renders general app preferences (language, start route, league, table options, and non-destructive reset confirmation).
 * @param props
 */
export function GeneralSettings({
  preferences,
  change,
  reset,
  confirming,
  confirmReset,
}) {
  return (
    <>
      <div className="settings-choice">
        <b>{tr("Language")}</b>
        <Picker
          label={tr("Language")}
          value={preferences.language}
          onChange={(code) => change("language", code)}
          options={[
            { id: "en", name: "English" },
            { id: "es", name: "Español" },
            { id: "fr", name: "Français" },
            { id: "de", name: "Deutsch" },
            { id: "pt", name: "Português" },
          ]}
        />
      </div>
      <div>
        <b>{tr("Start page")}</b>
        <Tabs
          items={["Home", "Last", "Leagues", "My Clubs"]}
          value={[Page.home, "recent", Page.leagues, Page.myClubs].indexOf(
            preferences.startPage,
          )}
          onChange={(index) =>
            change(
              "startPage",
              [Page.home, "recent", Page.leagues, Page.myClubs][index],
            )
          }
        />
      </div>
      <div>
        <b>{tr("Starting league")}</b>
        <Picker
          label={tr("Starting league")}
          value={preferences.startLeague}
          options={[{ id: "last", name: "Last league" }, ...leagueOptions]}
          onChange={(v) => change("startLeague", v)}
        />
      </div>
      <div>
        <b>{tr("Club search")}</b>
        <Tabs
          label={tr("Club search")}
          items={["Popular first", "By league"]}
          value={Number(preferences.clubSearchOrder === "league")}
          onChange={(i) => change("clubSearchOrder", i ? "league" : "popular")}
        />
      </div>
      <div className="settings-choice">
        <b>{tr("Standings rows")}</b>
        <Picker
          label={tr("Standings rows")}
          value={preferences.visibleRows}
          options={sizes.map((id) => ({
            id,
            name: id ? String(id) : "All",
          }))}
          onChange={(value) => change("visibleRows", value)}
        />
      </div>
      {[
        [
          "headlines",
          "Home headlines",
          "Show popular club results and football news.",
        ],
        ["dense", "Compact rows", "Reduce spacing in standings and stats."],
        [
          "showForm",
          "Recent form",
          "Show the last five results beside each club.",
        ],
        [
          "showZones",
          "Qualification colours",
          "Mark promotion, European places and relegation.",
        ],
        [
          "autoRefresh",
          "Automatic updates",
          "Refresh day-old data when you open Ludos.",
        ],
        [
          "collapse",
          "Collapse navigation",
          "Use a smaller menu when scrolling down.",
        ],
        ["still", "Reduce motion", "Turn off entrance and scroll effects."],
      ].map(([key, label, description]) => (
        <div key={key} className="flex justify-between items-center gap-2">
          <span>
            <b>{tr(label)}</b>
            <small>{tr(description)}</small>
          </span>
          <Toggle
            shortTooltip
            label={tr(label)}
            value={preferences[key]}
            onChange={(v) => change(key, v)}
          />
        </div>
      ))}
      <div className="reset-options">
        {confirming ? (
          <>
            <small>
              {tr(
                "Restore default settings? Saved clubs and reminders will stay.",
              )}
            </small>
            <FormaAction
              onClick={() => {
                reset();
                confirmReset(false);
              }}
            >
              {tr("Restore defaults")}
            </FormaAction>{" "}
            <FormaAction onClick={() => confirmReset(false)}>
              {tr("Cancel")}
            </FormaAction>
          </>
        ) : (
          <FormaAction onClick={() => confirmReset(true)}>
            {tr("Reset settings")}
          </FormaAction>
        )}
      </div>
    </>
  );
}
