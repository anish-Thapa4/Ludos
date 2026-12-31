import { CountryFlag } from "../../components/CountryFlag.jsx";
import { countryCode as originCode } from "../../utils/clubCountry.js";
// The current club profile and the sources for its historical totals.
import { tr } from "../../utils/i18n.js";
import * as standing from "../../data/stats.mjs";
import { lazy, Suspense } from "react";
import { clubLabel } from "../../utils/clubOrigin.js";
import {
  Star,
  Trophy,
  Medal,
  Shield,
  Globe,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { Loading, Action as FormaAction, Accordion } from "@anish-thapa4/forma";

import { competitionNames, formatPosition } from "../../utils/football.js";
import { ClubCrest } from "../../components/ClubCrest.jsx";
import { records, trophyCount } from "./rankings.js";

const ClubSeason = lazy(() => import("./ClubSeason.jsx"));

const sources = [
  "SK_Slavia_Prague",
  "ŠK_Slovan_Bratislava",
  "Sabah_FC_(Azerbaijan)",
  "List_of_English_football_champions",
  "List_of_German_football_champions",
  "List_of_Spanish_football_champions",
  "List_of_Italian_football_champions",
  "List_of_FA_Cup_finals",
  "DFB-Pokal",
  "Copa_del_Rey",
  "Coppa_Italia",
  "List_of_Coupe_de_France_finals",
  "List_of_European_Cup_and_UEFA_Champions_League_finals",
  "List_of_UEFA_Cup_and_Europa_League_finals",
  ...[
    "Austrian",
    "Belgian",
    "Dutch",
    "French",
    "Greek",
    "Norwegian",
    "Portuguese",
    "Turkish",
    "Ukrainian",
  ].map((s) => "List_of_" + s + "_football_champions"),
];
const domesticCups = [
  "FA Cup",
  "DFB-Pokal",
  "Copa del Rey",
  "Coppa Italia",
  "Domestic cups",
];
const categories = [
  ["leagueTitles", "League titles", Medal],
  ["domesticCups", "Domestic cups", Shield],
  ["championsLeague", "European Cup / Champions League", Trophy],
  ["europaLeague", "UEFA Cup / Europa League", Globe],
];

/**
 * Renders the selected club's trophy breakdown, current table positions, cup ties, and recent/upcoming matches.
 * @param props
 */
export function ClubHonours({
  loading,
  focusRef,
  teams,
  data,
  hour12,
  tracked,
  track,
}) {
  const team = teams[0];
  const record = records[team.id];
  const wiki = record?.wiki
    ? "https://en.wikipedia.org/wiki/" +
      encodeURIComponent(record.wiki.replaceAll(" ", "_"))
    : "https://en.wikipedia.org/wiki/Special:Search?search=" +
      encodeURIComponent(team.name + " football club");
  const total = trophyCount(record, "total");
  return (
    <aside
      id="club"
      ref={focusRef}
      tabIndex={0}
      className="card honours"
      aria-live="polite"
    >
      <div className="profile-heading">
        <ClubCrest team={team} size={46} />
        <div className="grow min-w-0">
          <h1>{team.name}</h1>
          <small>
            <CountryFlag code={originCode(team)} size={16} /> {clubLabel(team)}
          </small>
        </div>
        <div className="text-right">
          <strong>{record ? total : "—"}</strong>
          <small>{tr("Trophies")}</small>
        </div>
      </div>
      <FormaAction
        className="watch-club"
        aria-pressed={tracked}
        onClick={() => track(team.id)}
      >
        <Star size={16} fill={tracked ? "currentColor" : "none"} />
        {tracked ? tr("Remove from My Clubs") : tr("Add to My Clubs")}
      </FormaAction>
      <div className="flex flex-wrap gap-2 mt-2">
        <a
          className="pill text-label no-underline"
          href={"./stats/?squad=" + team.id + "#players"}
        >
          {tr("Players")} <ChevronRight size={14} />
        </a>
        <a
          className="pill text-label no-underline"
          href={"./feed/?club=" + team.id}
        >
          {tr("Club Feed")} <ChevronRight size={14} />
        </a>
      </div>
      {record ? (
        <dl className="honours-grid">
          {categories.map(([field, label, Icon]) => {
            if (field === "domesticCups")
              label =
                team.leagueIndex === 15
                  ? "Coupe de France"
                  : (domesticCups[team.leagueIndex] ?? "Domestic cups");
            if (field === "leagueTitles" && team.leagueIndex === 1)
              label = "German championships";
            return (
              <div key={field}>
                <dt>
                  <Icon size={16} />
                  {tr(label)}
                </dt>
                <dd>{record?.[field] ?? "—"}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <small>{tr("Trophy counts are not available for this club.")}</small>
      )}
      <div className="season-positions">
        {teams.map((entry) => (
          <div key={entry.leagueIndex}>
            <span>{competitionNames[entry.leagueIndex]}</span>
            <b>{formatPosition(standing.rank(entry))}</b>
            <span>{standing.points(entry)} pts</span>
          </div>
        ))}
      </div>
      <a
        className="mt-3.5 flex items-center gap-2 rounded-2xl bg-canvas p-3 text-sm font-semibold no-underline hover:underline"
        href={wiki}
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookOpen size={17} /> {team.name} {tr("on Wikipedia")}{" "}
        <ChevronRight className="ml-auto" size={16} />
      </a>
      {loading ? (
        <Loading label={tr("Loading matches…")} />
      ) : (
        <Suspense fallback={<Loading label={tr("Loading matches…")} />}>
          <ClubSeason {...{ team, data, hour12 }} />
        </Suspense>
      )}
    </aside>
  );
}

/**
 * Collapsible disclaimer and reference links explaining which competitions feed the club trophy counts.
 */
export function TrophySources() {
  return (
    <section className="stats-sources">
      <Accordion
        items={[
          {
            title: tr("Sources and counting rules"),
            content: (
              <>
                <p>
                  Totals include the four competitions shown. A dash means the
                  count is unavailable. Domestic cup counts cover England,
                  Germany, Spain, Italy and France. Supercups and smaller cups
                  are excluded.
                </p>
                <div className="source-links">
                  <a href="https://www.fff.fr/448-les-clubs-les-plus-titres-en-coupe-de-france.html">
                    French Football Federation cup records
                  </a>
                  <a href="https://rsssf.org/tablesf/franchamp.html">
                    French league champions by club
                  </a>
                  {sources.map((source) => (
                    <a
                      key={source}
                      href={"https://en.wikipedia.org/wiki/" + source}
                    >
                      {source.replaceAll("_", " ")}
                    </a>
                  ))}
                </div>
              </>
            ),
          },
        ]}
      />
    </section>
  );
}
