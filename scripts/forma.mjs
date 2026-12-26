import fs from "node:fs";
import postcss from "postcss";

// Import the same Forma layer without its duplicate Tailwind reset and
// bundled faces. Ludos supplies the reset and loads the selected fonts.
export function formaStyles() {
  const source = fs.readFileSync(
    new URL(import.meta.resolve("@anish-thapa4/forma/styles.css")),
    "utf8",
  );
  const root = postcss.parse(source);
  root.walkAtRules("font-face", (rule) => rule.remove());
  root.walkAtRules("layer", (rule) => {
    if (["base", "properties", "theme"].includes(rule.params)) rule.remove();
  });
  root.walkRules((rule) => {
    // Frosted material is owned by Ludos so content never inherits blur.
    if (/data-design=(Brutalism|Gazette|Frosted)/.test(rule.selector))
      rule.remove();
  });
  const reader =
    /\.forma-(quiz|choice|page[r]|reading-|checklist|time-ends|article-header|definition|term|contents|quote|slider|grip|progress-ring)|\.reader\b/;
  const files = new Map();
  for (const part of ["core", "reader"]) {
    const copy = root.clone();
    copy.walkRules((rule) => {
      if (reader.test(rule.selector) !== (part === "reader")) rule.remove();
    });
    copy.walkAtRules((rule) => {
      if (part === "reader" && !rule.nodes?.length) rule.remove();
    });
    files.set(
      "virtual:forma-" + part + ".css",
      "@layer forma{" + copy.toString() + "}",
    );
  }
  return {
    name: "forma-styles",
    resolveId(id) {
      if (files.has(id)) return id;
    },
    load(id) {
      return files.get(id);
    },
  };
}
