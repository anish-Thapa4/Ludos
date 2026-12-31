export const local = (names) =>
  names[
    ["en", "de", "es", "fr", "pt"].indexOf(document.documentElement.lang)
  ] ?? names[0];
export const sides = (g) => [g.home, g.away];
