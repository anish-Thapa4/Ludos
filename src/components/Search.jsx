import { Search as EmptyIcon } from "lucide-react";
import { EmptyState } from "@anish-thapa4/forma";
// Search the local club directory immediately and request schedules only after typing pauses.
import { tr } from "../utils/i18n.js";
import { Fragment, useEffect, useState } from "react";
import { openMatchDialog } from "./Dialog.jsx";
import { SearchBox } from "./SearchBox.jsx";
import { PickerOption } from "./PickerOption.jsx";
import { clubLabel, countryCode, countryName } from "../utils/clubOrigin.js";
import { clubGroups, matchingClubs } from "../utils/clubs.js";
import { codes, competitionNames, leagues } from "../data/competitions.mjs";
import { competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import { useCurrent } from "../data/useCurrent.js";
import { usePlayerFeeds } from "./usePlayerFeeds.js";
import { scheduleFor, gameKey } from "../utils/matchday.mjs";
import { date, simplify } from "../utils/football.js";

/**
 * Global search and club-tracking sheet. Filters the local directory immediately and debounces schedule fetches for matches.
 * @param props
 */
export default function Search({
  clubs,
  preferences,
  modal,
  trackedIds,
  showClubInLeague,
  track,
  toast,
  data,
  setData,
  close,
  onGame,
}) {
  const [clubSearch, setClubSearch] = useState("");
  const global = modal === "Search clubs";
  const query = clubSearch.trim().toLowerCase();
  const { entries } = usePlayerFeeds(global && query ? leagues : []);
  const terms = simplify(query);
  const players = terms
    ? [
        ...new Map(
          entries
            .filter((p) => simplify(p.name).includes(terms))
            .map((p) => [p.id, p]),
        ).values(),
      ].slice(0, 12)
    : [];
  const competitions = codes
    .map((_, i) => i)
    .filter((i) => competitionNames[i].toLowerCase().includes(query));
  const countryMatches = terms
    ? Object.entries(clubs).filter(
        ([, [team]]) => simplify(countryName(countryCode(team))) === terms,
      )
    : [];
  const directory = countryMatches.length
    ? Object.fromEntries(countryMatches)
    : clubs;
  const filter = countryMatches.length ? "" : query;
  const ids =
    global && query ? matchingClubs(directory, filter).map((t) => t.id) : [];
  const [requested, setRequested] = useState([]);
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => setRequested(key.split(",")), 250);
    return () => clearTimeout(timer);
  }, [key]);
  useCurrent(data, setData, null, requested);
  const matches = ids.length
    ? scheduleFor(data, ids)
        .filter((g) => !g.done && Date.parse(g.date) > Date.now())
        .slice(0, 5)
    : [];
  return (
    <>
      <SearchBox
        autoFocus
        query={clubSearch}
        onChange={setClubSearch}
        label={tr("Find a club")}
      />
      <div className="club-results" key={clubSearch}>
        {clubGroups(directory, filter, preferences.clubSearchOrder).map(
          ([label, teams]) => (
            <Fragment key={label}>
              <h4 aria-level={3}>{label}</h4>
              {teams.map((team) => (
                <PickerOption
                  key={team.id}
                  team={team}
                  title={team.name}
                  sub={clubLabel(team)}
                  tracking={modal === "Track a club"}
                  selected={
                    modal === "Track a club" && trackedIds.includes(team.id)
                  }
                  click={() =>
                    modal === "Search clubs"
                      ? showClubInLeague(team.leagueIndex, team.id)
                      : track(team.id)
                  }
                />
              ))}
            </Fragment>
          ),
        )}
        {query && global && (
          <>
            {competitions.map((i) => (
              <a
                key={i}
                className="choice"
                href={competitionPath(i, current, !leagues.includes(i))}
              >
                {competitionNames[i]}
              </a>
            ))}
            {matches.map((g) => (
              <PickerOption
                key={gameKey(g)}
                title={g.teams.map((t) => t.name).join(" vs ")}
                sub={g.competition + " · " + date(g.date)}
                click={() => openMatchDialog(close, onGame, g)}
              />
            ))}
            {players.length > 0 && <h4 aria-level={3}>{tr("Players")}</h4>}
            {players.map((p) => (
              <a className="choice" key={p.id} href={"./stats/?player=" + p.id}>
                {p.name} · {p.team}
              </a>
            ))}
          </>
        )}
        <EmptyState
          icon={<EmptyIcon size={24} />}
          title={tr("No matching clubs.")}
        />
      </div>
      {modal === "Track a club" && toast}
    </>
  );
}
