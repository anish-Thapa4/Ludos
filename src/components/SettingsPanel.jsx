// Preserve reset confirmation while moving between settings sections.
import { tr } from "../utils/i18n.js";
import "../styles/SettingsPanel.css";
import { EmptyState, Action as FormaAction } from "@anish-thapa4/forma";
import { accents, fonts } from "../utils/appearance.js";
import { lazy, Suspense, useState } from "react";
import { Settings as EmptyIcon, Check, RotateCcw } from "lucide-react";
import { SearchBox } from "./SearchBox.jsx";
import { SettingsQuery, Group, MenuRow, SwitchRow } from "./SettingsRows.jsx";
import { Tabs } from "./Tabs.jsx";
import { GeneralSettings } from "./GeneralSettings.jsx";

const DeviceData = lazy(() => import("./DeviceData.jsx"));
const intervals = [5, 15, 30, 60];
const days = [1, 3, 5, 7];

/**
 * Tabbed preferences dialog grouping general, match, design, and font options for mobile-friendly browsing.
 * Preserves reset confirmation state while switching sections.
 * @param props
 */
export function SettingsPanel({ theme, setTheme, preferences, change, reset }) {
  const [confirming, confirmReset] = useState(false);
  const [text, setText] = useState("");
  const query = text.trim().toLocaleLowerCase();
  const [section, setSection] = useState(0);
  return (
    <div className="preferences">
      <div className="settings-header">
        <small>{tr("Saved on this device")}</small>
        <div className="reset-options">
          {confirming ? (
            <>
              <small>
                {tr(
                  "Restore default settings? Saved clubs and reminders will stay.",
                )}
              </small>
              <FormaAction
                className="pill on"
                onClick={() => {
                  reset();
                  confirmReset(false);
                }}
              >
                {tr("Restore defaults")}
              </FormaAction>{" "}
              <FormaAction className="pill" onClick={() => confirmReset(false)}>
                {tr("Cancel")}
              </FormaAction>
            </>
          ) : (
            <FormaAction className="pill on" onClick={() => confirmReset(true)}>
              <RotateCcw size={16} />
              {tr("Restore Defaults")}
            </FormaAction>
          )}
        </div>
      </div>
      {!query && (
        <Tabs
          className="settings-sections"
          items={["General", "Matches", "Design", "Data"]}
          value={section}
          onChange={setSection}
        />
      )}
      <div className="settings-scroll">
        <SearchBox label="Search settings" query={text} onChange={setText} />
        <SettingsQuery.Provider value={query}>
          <div
            className="settings-body"
            key={query || section}
            data-search={!!query}
          >
            {(query || section === 0) && (
              <GeneralSettings {...{ preferences, change }} />
            )}
            {(query || section === 1) && (
              <>
                <Group title="Matches">
                  <MenuRow
                    label="Clock format"
                    options={[
                      { id: "auto", name: "Automatic" },
                      { id: false, name: "24-hour" },
                      { id: true, name: "12-hour" },
                    ]}
                    value={preferences.hour12}
                    onChange={(v) => change("hour12", v)}
                  />
                  <MenuRow
                    label="Kickoff reminders"
                    hint="Applies to all reminders while Ludos is open."
                    options={intervals.map((id) => ({ id, name: id + " min" }))}
                    value={preferences.minutes}
                    onChange={(v) => change("minutes", v)}
                  />
                </Group>
                <Group title="Fixtures">
                  <MenuRow
                    label="Matchdays per list"
                    hint="Include earlier results and later fixtures from the selected date."
                    options={days.map((id) => ({ id, name: String(id) }))}
                    value={preferences.matchdays}
                    onChange={(v) => change("matchdays", v)}
                  />
                  <SwitchRow
                    label="Fixtures first"
                    hint="Desktop match order"
                    value={preferences.fixturesFirst}
                    onChange={(v) => change("fixturesFirst", v)}
                  />
                </Group>
              </>
            )}
            {(query || section === 2) && (
              <>
                <Group
                  title="Appearance"
                  keywords={["System", "Light", "Dark", "Design"]}
                >
                  <Tabs
                    items={["System", "Light", "Dark"]}
                    value={theme}
                    onChange={setTheme}
                  />
                </Group>
                <Group
                  title="Accent"
                  keywords={["Design", ...Object.keys(accents)]}
                >
                  <div
                    className="accent-options"
                    role="group"
                    aria-label={tr("Accent")}
                  >
                    {Object.entries(accents).map(([name, color]) => (
                      <FormaAction
                        key={name}
                        aria-label={tr(name)}
                        aria-pressed={preferences.accent === name}
                        onClick={() => change("accent", name)}
                        className="accent-choice"
                      >
                        <span style={{ background: color }}>
                          {preferences.accent === name && <Check size={16} />}
                        </span>
                        {tr(name)}
                      </FormaAction>
                    ))}
                  </div>
                </Group>
                {!query && (
                  <div className="rounded-2xl border border-line bg-canvas p-5">
                    <small>{tr("Preview")}</small>
                    <h2 className="my-2">{tr("Matchday at home")}</h2>
                    <p>
                      {tr(
                        "Follow your favourite teams, check the scores and see who plays next.",
                      )}
                    </p>
                  </div>
                )}
                <Group title="Contrast">
                  <SwitchRow
                    label="High contrast"
                    hint="Stronger borders, clearer text and solid controls."
                    value={preferences.contrast}
                    onChange={(v) => change("contrast", v)}
                  />
                </Group>
                <Group title="Fonts">
                  {["headingFont", "bodyFont"].map((key) => (
                    <MenuRow
                      key={key}
                      label={
                        key === "headingFont" ? tr("Headings") : tr("Body")
                      }
                      options={fonts[key].map((name) => ({ id: name, name }))}
                      value={preferences[key]}
                      onChange={(v) => change(key, v)}
                    />
                  ))}
                </Group>
              </>
            )}
            {(query || section === 3) && (
              <Group
                title="Browser storage"
                keywords={[
                  "Data",
                  "Download backup",
                  "Open backup",
                  "Clear selected",
                  "Cached schedules",
                  "Data to include",
                  "Select all",
                  "Stars and reminders",
                  "Settings and layout",
                  "Clubs, national teams, players and competitions",
                  "Restore selected",
                ]}
              >
                <Suspense fallback={<small>{tr("Loading…")}</small>}>
                  <DeviceData />
                </Suspense>
              </Group>
            )}
            {query &&
              !tr("Restore Defaults").toLocaleLowerCase().includes(query) && (
                <EmptyState
                  icon={<EmptyIcon size={24} />}
                  title={tr("No matching settings")}
                >
                  {tr("Try a different search.")}
                </EmptyState>
              )}
          </div>
        </SettingsQuery.Provider>
      </div>
    </div>
  );
}
