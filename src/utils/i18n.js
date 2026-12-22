import { useEffect, useState } from "react";

const catalogs = import.meta.glob("../locales/*.json", { import: "default" });
let messages = {};
export function tr(text) {
  return Object.hasOwn(messages, text) ? messages[text] : text;
}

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
