import { codes } from "../../data/competitions.mjs";

export const widgets = {
  day: "Matchday and table",
  week: "Seven days",
  links: "Shortcuts",
};
export const defaultLayout = ["day", "week", "links"];

export function layout(value) {
  if (Array.isArray(value))
    value = value.map((key) => (key === "pinned" ? "week" : key));
  return Array.isArray(value) &&
    value.length &&
    value.every((key) => typeof key === "string" && Object.hasOwn(widgets, key))
    ? [...new Set(value)]
    : defaultLayout;
}

export const favourites = (value) =>
  Array.isArray(value)
    ? [...new Set(value.filter((code) => codes.includes(code)))]
    : [];
