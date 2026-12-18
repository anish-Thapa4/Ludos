import { Action as FormaAction } from "@anish-thapa4/forma";
import { Toggle, Dropdown, Badge } from "@anish-thapa4/forma";
import { accents, fonts } from "../utils/appearance.js";
import { useState } from "react";
import { Check } from "lucide-react";
import { Tabs } from "./Tabs.jsx";

const designs = [
  ["Classic", "Clean, rounded and monochrome"],
  ["Frosted", "Translucent panels and soft colour"],
  ["Brutalism", "Bold borders and sharp corners"],
  ["Terrace", "Pitch greens and warm ivory"],
  ["Gazette", "Newsprint tones and fine rules"],
];
const sizes = [0, 5, 10, 15];
// Group local preferences so a phone can preview each style without a long scroll.
export function SettingsPanel({ theme, setTheme, preferences, change }) {
  const [section, setSection] = useState(0);
  return (
    <div className="preferences">
      <Tabs
        className="settings-sections"
        items={["General", "Design", "Fonts"]}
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
                items={["Last page", "Leagues", "My Clubs"]}
                value={["last", 0, 4].indexOf(preferences.startPage)}
                onChange={(index) => change("startPage", ["last", 0, 4][index])}
              />
            </div>
            <div>
              <b>Clock format</b>
              <Tabs
                items={["24-hour", "12-hour"]}
                value={Number(preferences.hour12)}
                onChange={(index) => change("hour12", index === 1)}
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
          </>
        )}
        {section === 1 && (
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
              <div
                className="mt-2 flex justify-between"
                role="group"
                aria-label="Accent"
              >
                {Object.entries(accents).map(([name, color]) => (
                  <FormaAction
                    key={name}
                    aria-label={name}
                    aria-pressed={preferences.accent === name}
                    onClick={() => change("accent", name)}
                    className="grid size-10 place-items-center rounded-full"
                    style={{ background: color, color: "var(--accent-ink)" }}
                  >
                    {preferences.accent === name && <Check size={19} />}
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
        {section === 2 && (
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
                values={fonts}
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
