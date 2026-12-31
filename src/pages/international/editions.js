import { tr } from "../../utils/i18n.js";

export const worldEditions = {
  "world-2026": "2026",
  "qual-uefa": "UEFA",
  "qual-afc": "AFC",
  "qual-caf": "CAF",
  "qual-concacaf": "Concacaf",
  "qual-conmebol": "CONMEBOL",
  "qual-ofc": "OFC",
  "qual-playoff": "Intercontinental play-offs",
};
export const isWorld = (edition) => Object.hasOwn(worldEditions, edition);
export function worldLabel(edition) {
  return edition === "world-2026"
    ? tr("World Cup") + " 2026"
    : tr("World Cup qualifiers") + " · " + tr(worldEditions[edition]);
}
export function groupPath({ edition, group }) {
  return (
    "./international/?edition=" +
    edition +
    (edition === "nations-2027" ? "&league=" + group[0] : "")
  );
}
