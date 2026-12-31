// Contracts for normalized feeds and user preferences. Runtime checks live in migrate and snapshot-io.
export type Club = { id: string; name: string; logo?: string };
export type Side = Club & {
  score?: string;
  win?: boolean;
  pens?: number | string;
};
export type State =
  "scheduled" | "live" | "final" | "postponed" | "suspended" | "cancelled";
export interface Game {
  date: string;
  venue?: string;
  endDate?: string;
  state: State;
  done: boolean;
  status?: string;
  detail?: string;
  timeTBD?: boolean;
  note?: string;
  round: string;
  teams: Side[];
}
export interface Team extends Club {
  stats: string[];
  form: string[];
  group?: string;
  zone?: string;
  matches?: Game[];
}
export interface Competition {
  year: number;
  season: string;
  updated: number;
  table?: Team[];
  games: Game[];
}
export interface Preferences {
  design: string;
  accent: string;
  hour12: boolean | "auto";
  language: "en" | "es" | "fr" | "de" | "pt";
  dense: boolean;
  contrast: boolean;
  still: boolean;
  startLeague: number | "last";
  clubSearchOrder: "popular" | "league";
  minutes: number;
  matchdays: number;
  fixturesFirst: boolean;
  autoRefresh: boolean;
  headlines: boolean;
  showForm: boolean;
  showZones: boolean;
  collapse: boolean;
  startPage: number | "recent";
  visibleRows: number;
  headingFont: string;
  bodyFont: string;
}
export interface ESPNStatus {
  type?: {
    name?: string;
    state?: string;
    completed?: boolean;
    shortDetail?: string;
    detail?: string;
  };
  displayClock?: string;
  clock?: number;
  period?: number;
}
export interface Story {
  headline: string;
  url: string;
  published: string;
  category: string;
  teamIds?: string[];
}
