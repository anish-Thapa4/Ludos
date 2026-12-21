import { Page } from "../data/routes.mjs";
import "./SettingsPanel.css";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { Toggle, Dropdown, Badge } from "@anish-thapa4/forma";
import { accents, fonts, designs } from "../utils/appearance.js";
import { useState } from "react";
import { Check } from "lucide-react";
import { Tabs } from "./Tabs.jsx";

import { Dropdown as Picker } from "./Dropdown.jsx";
import { leagueOptions } from "../data/competitions.mjs";
const intervals = [5, 15, 30, 60];
const days = [1, 3, 5, 7];
const sizes = [0, 5, 10, 15];
// Group local preferences so a phone can preview each style without a long scroll.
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
          <>
            <label className="grid gap-2 font-semibold">
              Display name
              <input
                className="field text-base font-normal"
                placeholder="Your name in My Clubs"
                maxLength={32}
                value={preferences.name}
                onChange={(e) => change("name", e.target.value)}
              />
            </label>
            <div>
              <b>Start page</b>
              <Tabs
                items={["Home", "Last", "Leagues", "My Clubs"]}
                value={[
                  Page.home,
                  "recent",
                  Page.leagues,
                  Page.myClubs,
                ].indexOf(preferences.startPage)}
                onChange={(index) =>
                  change(
                    "startPage",
                    [Page.home, "recent", Page.leagues, Page.myClubs][index],
                  )
                }
              />
            </div>
            <div>
              <b>Starting league</b>
              <Picker
                label="Starting league"
                value={preferences.startLeague}
                options={[
                  { id: "last", name: "Last league" },
                  ...leagueOptions,
                ]}
                onChange={(v) => change("startLeague", v)}
              />
            </div>
            <div>
              <b>Club search</b>
              <Tabs
                label="Club search"
                items={["Popular first", "By league"]}
                value={Number(preferences.clubSearchOrder === "league")}
                onChange={(i) =>
                  change("clubSearchOrder", i ? "league" : "popular")
                }
              />
            </div>
            <div>
              <b>Visible standings rows</b>
              <Tabs
                items={["All", "5", "10", "15"]}
                value={sizes.indexOf(preferences.visibleRows)}
                onChange={(index) => change("visibleRows", sizes[index])}
              />
            </div>
            {[
              ["dense", "Compact standings", "Fit more clubs on the screen."],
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
              [
                "still",
                "Reduce motion",
                "Turn off entrance and scroll effects.",
              ],
            ].map(([key, label, description]) => (
              <div
                key={key}
                className="flex justify-between items-center gap-2"
              >
                <span>
                  <b>{label}</b>
                  <small>{description}</small>
                </span>
                <Toggle
                  shortTooltip
                  label={label}
                  value={preferences[key]}
                  onChange={(v) => change(key, v)}
                />
              </div>
            ))}
            <div className="reset-options">
              {confirming ? (
                <>
                  <small>
                    Restore default settings? Saved clubs and reminders will
                    stay.
                  </small>
                  <FormaAction
                    onClick={() => {
                      reset();
                      confirmReset(false);
                    }}
                  >
                    Restore defaults
                  </FormaAction>{" "}
                  <FormaAction onClick={() => confirmReset(false)}>
                    Cancel
                  </FormaAction>
                </>
              ) : (
                <FormaAction onClick={() => confirmReset(true)}>
                  Reset settings
                </FormaAction>
              )}
            </div>
          </>
        )}
        {section === 1 && (
          <>
            <div>
              <b>Clock format</b>
              <Tabs
                items={["Automatic", "24-hour", "12-hour"]}
                value={["auto", false, true].indexOf(preferences.hour12)}
                onChange={(index) =>
                  change("hour12", ["auto", false, true][index])
                }
              />
            </div>

            <div>
              <b>Matchdays per list</b>
              <small>
                Include earlier results and later fixtures from the selected
                date.
              </small>
              <Tabs
                items={days.map(String)}
                value={days.indexOf(preferences.matchdays)}
                onChange={(i) => change("matchdays", days[i])}
              />
            </div>
            <div>
              <b>Kickoff reminders</b>
              <small>Applies to all reminders while Ludos is open.</small>
              <Tabs
                items={intervals.map((n) => n + " min")}
                value={intervals.indexOf(preferences.minutes)}
                onChange={(i) => change("minutes", intervals[i])}
              />
            </div>
            <div>
              <b>Desktop match order</b>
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
              <b>Appearance</b>
              <Tabs
                items={["System", "Light", "Dark"]}
                value={theme}
                onChange={setTheme}
              />
            </div>
            <div>
              <b>Accent</b>
              <div className="accent-options" role="group" aria-label="Accent">
                {Object.entries(accents).map(([name, color]) => (
                  <FormaAction
                    key={name}
                    aria-label={name}
                    aria-pressed={preferences.accent === name}
                    onClick={() => change("accent", name)}
                    className="accent-choice"
                  >
                    <span style={{ background: color }}>
                      {preferences.accent === name && <Check size={16} />}
                    </span>
                    {name}
                  </FormaAction>
                ))}
              </div>
            </div>
            <div>
              <b>Theme</b>
              <div className="mt-2 grid gap-2">
                {designs.map(([label, description]) => (
                  <FormaAction
                    key={label}
                    aria-label={label}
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
                      <b>{label}</b>
                      <small>{description}</small>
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
              <small>Preview</small>
              <h2 className="my-2">Matchday at home</h2>
              <p>
                Follow your favourite teams, check the scores and see who plays
                next.
              </p>
            </div>
            {["headingFont", "bodyFont"].map((key) => (
              <Dropdown
                shortTooltip
                key={key}
                label={key === "headingFont" ? "Headings" : "Body"}
                values={fonts[key]}
                value={preferences[key]}
                onChange={(v) => change(key, v)}
              />
            ))}
          </>
        )}
      </div>
      <div className="flex justify-between items-center pt-3">
        <small>Saved automatically on this device</small>
        <Badge>{preferences.design}</Badge>
      </div>
    </div>
  );
}
