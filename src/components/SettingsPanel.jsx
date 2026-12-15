import { Tabs } from "./Tabs.jsx";

// Lets the user switch between system, light and dark appearance.
export function SettingsPanel({ theme, setTheme }) {
  return (
    <div className="p-5">
      <h4 className="mb-2">Appearance</h4>
      <Tabs
        items={["System", "Light", "Dark"]}
        value={theme}
        onChange={setTheme}
      />
    </div>
  );
}
