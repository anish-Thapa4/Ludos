/**
 * Dynamically imports optional font stylesheets only when selected in user preferences.
 * @param {{ headingFont: string, bodyFont: string }} preferences
 */
export function loadFonts({ headingFont, bodyFont }) {
  if ([headingFont, bodyFont].includes("Source Serif 4"))
    import("@fontsource-variable/source-serif-4");
  if (headingFont === "Gaegu") import("@fontsource/gaegu/latin-700.css");
  if (bodyFont === "Gamja Flower")
    import("@fontsource/gamja-flower/latin-400.css");
}
