// Preserve reset confirmation while moving between settings sections.
import { tr } from "../utils/i18n.js";
import "../styles/SettingsPanel.css";
import { Action as FormaAction, Dropdown, Badge } from "@anish-thapa4/forma";
import { accents, fonts, designs } from "../utils/appearance.js";
import { useState } from "react";
import { Check } from "lucide-react";
import { Tabs } from "./Tabs.jsx";
import { GeneralSettings } from "./GeneralSettings.jsx";

const intervals = [5, 15, 30, 60];
const days = [1, 3, 5, 7];

/**
 * Tabbed preferences dialog grouping general, match, design, and font options for mobile-friendly browsing.
 * Preserves reset confirmation state while switching sections.
 * @param props
 */
export function SettingsPanel({ theme, setTheme, preferences, change, reset }) {
  const [confirming, confirmReset] = useState(false);
  const [section, setSection] = useState(0);
  return (
    <div className="preferences">
      <Tabs
        className="settings-sections"
        items={["General", "Matches", "Design", "Fonts"]}
        value={section}
        onChange={setSection}
      />
      <div className="settings-body" key={section}>
        {section === 0 && (
          <GeneralSettings
            {...{ preferences, change, reset, confirming, confirmReset }}
          />
        )}
        {section === 1 && (
          <>
            <div>
              <b>{tr("Clock format")}</b>
              <Tabs
                items={["Automatic", "24-hour", "12-hour"]}
                value={["auto", false, true].indexOf(preferences.hour12)}
                onChange={(index) =>
                  change("hour12", ["auto", false, true][index])
                }
              />
            </div>

            <div>
              <b>{tr("Matchdays per list")}</b>
              <small>
                {tr(
                  "Include earlier results and later fixtures from the selected date.",
                )}
              </small>
              <Tabs
                items={days.map(String)}
                value={days.indexOf(preferences.matchdays)}
                onChange={(i) => change("matchdays", days[i])}
              />
            </div>
            <div>
              <b>{tr("Kickoff reminders")}</b>
              <small>
                {tr("Applies to all reminders while Ludos is open.")}
              </small>
              <Tabs
                items={intervals.map((n) => n + " min")}
                value={intervals.indexOf(preferences.minutes)}
                onChange={(i) => change("minutes", intervals[i])}
              />
            </div>
            <div>
              <b>{tr("Desktop match order")}</b>
              <Tabs
                items={["Results first", "Fixtures first"]}
                value={Number(preferences.fixturesFirst)}
                onChange={(i) => change("fixturesFirst", !!i)}
              />
            </div>
          </>
        )}
        {section === 2 && (
          <>
            <div>
              <b>{tr("Appearance")}</b>
              <Tabs
                items={["System", "Light", "Dark"]}
                value={theme}
                onChange={setTheme}
              />
            </div>
            <div>
              <b>{tr("Accent")}</b>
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
            </div>
            <div>
              <b>{tr("Theme")}</b>
              <div className="mt-2 grid gap-2">
                {designs.map(([label, description]) => (
                  <FormaAction
                    key={label}
                    aria-label={tr(label)}
                    aria-pressed={preferences.design === label}
                    onClick={() => change("design", label)}
                    className="design-option"
                  >
                    <span
                      className={"sample sample-" + label}
                      aria-hidden="true"
                    >
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="grow">
                      <b>{tr(label)}</b>
                      <small>{tr(description)}</small>
                    </span>
                    {preferences.design === label && <Check size={17} />}
                  </FormaAction>
                ))}
              </div>
            </div>
          </>
        )}
        {section === 3 && (
          <>
            <div className="rounded-2xl border border-line bg-canvas p-5">
              <small>{tr("Preview")}</small>
              <h2 className="my-2">{tr("Matchday at home")}</h2>
              <p>
                {tr(
                  "Follow your favourite teams, check the scores and see who plays next.",
                )}
              </p>
            </div>
            {["headingFont", "bodyFont"].map((key) => (
              <Dropdown
                shortTooltip
                key={key}
                label={key === "headingFont" ? tr("Headings") : tr("Body")}
                values={fonts[key]}
                value={preferences[key]}
                onChange={(v) => change(key, v)}
              />
            ))}
          </>
        )}
      </div>
      <div className="flex justify-between items-center pt-3">
        <small>{tr("Saved on this device")}</small>
        <Badge>{tr(preferences.design)}</Badge>
      </div>
    </div>
  );
}
