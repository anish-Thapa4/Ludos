import { Tabs } from "./Tabs.jsx";
import { Check, Layers, Square, PanelsTopLeft } from "lucide-react";

const designs = [
  ["Classic", PanelsTopLeft],
  ["Frosted", Layers],
  ["Brutalism", Square],
];

// All preferences are applied immediately and stored in this browser.
export function SettingsPanel({ theme, setTheme, preferences, change }) {
  return (
    <div className="preferences grid gap-6 p-5">
      <label className="grid gap-2 font-semibold">
        Display name
        <input
          className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-base font-normal"
          placeholder="Your name in My Clubs"
          maxLength={32}
          value={preferences.name}
          onChange={(e) => change("name", e.target.value)}
        />
      </label>
      <div>
        <b>Appearance</b>
        <Tabs
          items={["System", "Light", "Dark"]}
          value={theme}
          onChange={setTheme}
        />
      </div>
      <div>
        <b>Design</b>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {designs.map(([label, Icon]) => (
            <button
              key={label}
              aria-pressed={preferences.design === label}
              onClick={() => change("design", label)}
              className="design-option"
            >
              <Icon size={22} />
              {label}
              {preferences.design === label && (
                <Check className="absolute right-1.5 top-1.5" size={13} />
              )}
            </button>
          ))}
        </div>
      </div>
      <div>
        <b>Start page</b>
        <Tabs
          items={["Leagues", "My Clubs"]}
          value={preferences.home === 4 ? 1 : 0}
          onChange={(index) => change("home", index ? 4 : 0)}
        />
      </div>
      {[
        ["dense", "Compact standings", "Fit more clubs on the screen."],
        ["still", "Reduce motion", "Turn off entrance and scroll effects."],
      ].map(([key, label, description]) => (
        <button
          key={key}
          className="flex items-center justify-between gap-3 text-left"
          role="switch"
          aria-checked={preferences[key]}
          onClick={() => change(key, !preferences[key])}
        >
          <span>
            <b>{label}</b>
            <small>{description}</small>
          </span>
          <span className="toggle" />
        </button>
      ))}
    </div>
  );
}
