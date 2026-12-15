import trophyRecords from "../data/records.json";
import {
  competitionNames,
  formatPosition,
  matchesSearch,
  scrollToTop,
} from "../utils/football.js";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { ClubCrest } from "../components/ClubCrest.jsx";
import { SearchBox } from "../components/SearchBox.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { PickerOption } from "../components/PickerOption.jsx";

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
const records = Object.fromEntries(
  trophyRecords.map((record) => [record.espnId, record]),
);
// Matches clubs to trophy records by ESPN ID for searching and sorting.
export function Stats({ clubs }) {
  let [query, setQuery] = useState(""),
    [sort, setSort] = useState(0),
    [id, setClubId] = useState("132"),
    teams = clubs[id] || Object.values(clubs)[0],
    team = teams[0],
    record = records[team.id],
    sortField = ["leagueTitles", "championsLeague"][sort],
    trophies = [
      {
        label:
          team.leagueIndex === 1 ? "German championships" : "League titles",
        count: record?.leagueTitles,
      },
      {
        label: [
          "FA Cup",
          "DFB-Pokal",
          "Copa del Rey",
          "Coppa Italia",
          "Domestic cups",
        ][team.leagueIndex],
        count: record?.domesticCups,
      },
      {
        label: "European Cup / Champions League",
        count: record?.championsLeague,
      },
      { label: "UEFA Cup / Europa League", count: record?.europaLeague },
    ];
  return (
    <>
      <h1>Trophy counts</h1>
      <p>
        Every club in these tables, and how often it has won the big ones.
        Checked 15 December 2026.
      </p>
      <div className="card pad">
        <div className="flex gap-3 items-center">
          <ClubCrest team={team} size={52} />
          <div>
            <h1>{team.name}</h1>
            <small>
              {teams
                .map(
                  (a) =>
                    formatPosition(a.stats[0]) +
                    " in the " +
                    competitionNames[a.leagueIndex] +
                    " · " +
                    a.stats[8] +
                    " pts",
                )
                .join(" · ")}
            </small>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 my-5">
          {trophies.map(({ label, count }) => (
            <div className="stat" key={label}>
              <h1>{count ?? "—"}</h1>
              <div className="flex gap-2">
                <Trophy size={15} />
                {label}
              </div>
            </div>
          ))}
        </div>
        <p>
          {trophies.reduce((total, trophy) => total + (trophy.count ?? 0), 0)}{" "}
          across the competitions listed here
          {team.id === "132"
            ? ", 35 German championships, 34 of them in the Bundesliga"
            : ""}
          . Supercups and smaller cups are not counted.
        </p>
      </div>
      <SearchBox query={query} onChange={setQuery} label="Find a club" />
      <Tabs
        className="chips"
        items={["League titles", "Champions Leagues", "A–Z"]}
        value={sort}
        onChange={setSort}
      />
      <div className="card">
        {Object.values(clubs)
          .map((a) => a[0])
          .filter((a) => matchesSearch(a, query))
          .sort(
            (a, b) =>
              (sort === 2
                ? 0
                : (records[b.id]?.[sortField] ?? -1) -
                  (records[a.id]?.[sortField] ?? -1)) ||
              a.name.localeCompare(b.name),
          )
          .map((a) => (
            <PickerOption
              key={a.id}
              team={a}
              title={a.name}
              sub={
                (records[a.id]?.leagueTitles ?? "—") +
                " league titles · " +
                (records[a.id]?.championsLeague ?? "—") +
                " Champions Leagues"
              }
              selected={id === a.id}
              click={() => {
                setClubId(a.id);
                scrollToTop();
              }}
            />
          ))}
      </div>
      <h3>Sources</h3>
      {sources.map((s) => (
        <a key={s} href={"https://en.wikipedia.org/wiki/" + s}>
          {s.replaceAll("_", " ")}
        </a>
      ))}
    </>
  );
}
