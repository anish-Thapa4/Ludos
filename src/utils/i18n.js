import { useEffect, useState } from "react";

const catalogs = import.meta.glob("../locales/*.json", { import: "default" });
let messages = {};
/**
 * Looks up the translated string for `text`, falling back to the original English key.
 * @param {string} text
 * @returns {string}
 */
export function tr(text) {
  return Object.hasOwn(messages, text) ? messages[text] : text;
}

/**
 * Loads the locale catalog for `language`, updates `document.documentElement.lang`, and triggers a re-render.
 * @param {string} language
 */
export function useLanguage(language) {
  const [, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    function apply(strings, code) {
      if (!active) return;
      messages = strings;
      document.documentElement.lang = code;
      refresh((n) => n + 1);
    }
    const load = catalogs["../locales/" + language + ".json"];
    if (load)
      load()
        .then((strings) => apply(strings, language))
        .catch(() => apply({}, "en"));
    else if (document.documentElement.lang !== "en") apply({}, "en");
    return () => {
      active = false;
    };
  }, [language]);
}
