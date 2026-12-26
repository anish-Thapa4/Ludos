// Merge validated local choices with defaults, then apply Forma and Ludos appearance settings.
import { useLanguage } from "./i18n.js";
import { useEffect, useLayoutEffect, useState } from "react";
import { apply } from "@anish-thapa4/forma";
import { accents, designs, fonts } from "./appearance.js";
import { read, save } from "./storage.js";
import { Page } from "../data/routes.mjs";
import { loadFonts } from "./fonts.js";
/** @type {import("../data/types").Preferences} */
export const defaults = {
  design: "Classic",
  accent: "purple",
  hour12: "auto",
  language: "en",
  dense: false,
  still: false,
  startLeague: "last",
  clubSearchOrder: "popular",
  minutes: 15,
  matchdays: 3,
  fixturesFirst: false,
  autoRefresh: true,
  headlines: true,
  showForm: true,
  showZones: true,
  collapse: true,
  startPage: Page.home,
  visibleRows: 10,
  headingFont: "Bricolage Grotesque",
  bodyFont: "Instrument Sans",
};

/**
 * Loads validated user preferences and theme, keeps Forma and CSS data attributes in sync, and persists changes.
 * @returns {object}
 */
export function usePreferences() {
  const [theme, setTheme] = useState(() => Number(read("theme")) || 0);
  const [preferences, setPreferences] = useState(() => {
    const saved = read("preferences") || {};
    return {
      ...defaults,
      ...saved,
      accent: Object.hasOwn(accents, saved.accent)
        ? saved.accent
        : defaults.accent,
      design: designs.some(([name]) => name === saved.design)
        ? saved.design
        : defaults.design,
      headingFont: fonts.headingFont.includes(saved.headingFont)
        ? saved.headingFont
        : defaults.headingFont,
      bodyFont: fonts.bodyFont.includes(saved.bodyFont)
        ? saved.bodyFont
        : defaults.bodyFont,
    };
  });
  useLanguage(preferences.language);
  /**
   * Updates one preference key; pairs Gamja Flower body text with Gaegu headings automatically.
   * @param {string} key
   * @param {unknown} value
   */
  function changePreference(key, value) {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "bodyFont" && value === "Gamja Flower"
        ? { headingFont: "Gaegu" }
        : {}),
    }));
  }
  useLayoutEffect(() => {
    const mode = ["system", "light", "dark"][theme];
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.dense = preferences.dense;
    root.dataset.form = preferences.showForm;
    root.dataset.zones = preferences.showZones;
    root.dataset.fixturesFirst = preferences.fixturesFirst;
    const sync = () => {
      if (preferences.design === "Frosted") import("../styles/glass.css");
      loadFonts(preferences);
      apply({ ...preferences, mode });
      // Forma appends "Variable" to its bundled faces. These are static fonts.
      if (preferences.bodyFont === "Gamja Flower")
        root.style.setProperty("--body-face", '"Gamja Flower", sans-serif');
    };
    sync();
    const system = matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, [theme, preferences]);
  useEffect(() => save("preferences", preferences), [preferences]);
  useEffect(() => save("theme", theme), [theme]);
  return { theme, setTheme, preferences, setPreferences, changePreference };
}
