// Startup choices, table preferences and the non-destructive settings reset.
import { tr } from "../utils/i18n.js";
import { Page } from "../data/routes.mjs";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { useContext } from "react";
import { SettingsQuery, Group, MenuRow, SwitchRow } from "./SettingsRows.jsx";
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
  const query = useContext(SettingsQuery);
  return (
    <>
      <Group title="General">
        <MenuRow
          label="Language"
          value={preferences.language}
          onChange={(v) => change("language", v)}
          options={[
            "English",
            "Español",
            "Français",
            "Deutsch",
            "Português",
          ].map((name, i) => ({ name, id: ["en", "es", "fr", "de", "pt"][i] }))}
        />
        <MenuRow
          label="Start page"
          value={preferences.startPage}
          onChange={(v) => change("startPage", v)}
          options={[
            { id: Page.home, name: "Home" },
            { id: "recent", name: "Last" },
            { id: Page.leagues, name: "Leagues" },
            { id: Page.myClubs, name: "My Clubs" },
          ]}
        />
        <MenuRow
          label="Starting league"
          value={preferences.startLeague}
          onChange={(v) => change("startLeague", v)}
          options={[{ id: "last", name: "Last league" }, ...leagueOptions]}
        />
        <MenuRow
          label="Club search"
          value={preferences.clubSearchOrder}
          onChange={(v) => change("clubSearchOrder", v)}
          options={[
            { id: "popular", name: "Popular first" },
            { id: "league", name: "By league" },
          ]}
        />
      </Group>
      <Group title="Standings">
        <MenuRow
          label="Standings rows"
          value={preferences.visibleRows}
          onChange={(v) => change("visibleRows", v)}
          options={sizes.map((id) => ({ id, name: id ? String(id) : "All" }))}
        />
        {[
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
        ].map(([key, label, hint]) => (
          <SwitchRow
            key={key}
            {...{ label, hint }}
            value={preferences[key]}
            onChange={(v) => change(key, v)}
          />
        ))}
      </Group>
      <Group title="Ludos">
        {[
          [
            "headlines",
            "Home headlines",
            "Show popular club results and football news.",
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
        ].map(([key, label, hint]) => (
          <SwitchRow
            key={key}
            {...{ label, hint }}
            value={preferences[key]}
            onChange={(v) => change(key, v)}
          />
        ))}
      </Group>
      {tr("Reset settings").toLocaleLowerCase().includes(query) && (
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
      )}
    </>
  );
}
