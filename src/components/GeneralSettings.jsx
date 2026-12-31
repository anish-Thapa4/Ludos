// Startup choices, table preferences.
import { Page } from "../data/routes.mjs";
import { Group, MenuRow, SwitchRow } from "./SettingsRows.jsx";
import { leagueOptions } from "../data/competitions.mjs";

const sizes = [0, 5, 10, 15];
/**
 * Renders general app preferences (language, start route, league, and table options).
 * @param props
 */
export function GeneralSettings({ preferences, change }) {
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
            { id: Page.planner, name: "Match planner" },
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
    </>
  );
}
