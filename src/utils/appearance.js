import { accents as palette } from "@anish-thapa4/forma";
export const accents = Object.fromEntries(
  ["purple", "blue", "green", "mono"].map((name) => [name, palette[name]]),
);
const sharedFonts = [
  "Bricolage Grotesque",
  "Instrument Sans",
  "Source Serif 4",
];
export const fonts = {
  bodyFont: [...sharedFonts, "Gamja Flower"],
  headingFont: [...sharedFonts, "Gaegu"],
};
export const designs = [
  ["Classic", "Clean, rounded and monochrome"],
  ["Frosted", "Liquid glass, soft colour and luminous edges"],
  ["Terrace", "Pitch greens and warm ivory"],
];
