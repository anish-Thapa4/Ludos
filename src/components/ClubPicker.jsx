import { useState } from "react";
import { Action } from "@anish-thapa4/forma";
import { ArrowRight, ChevronDown, Star } from "lucide-react";
import { coverage, matchingClubs, popularClubs } from "../utils/clubs.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { SearchBox } from "./SearchBox.jsx";

export function ClubPicker({ clubs, trackedIds, track, finish, openPicker }) {
  const [query, search] = useState("");
  const [more, expand] = useState(false);
  const filtering = !!query.trim();
  const choices = filtering
    ? matchingClubs(clubs, query)
    : popularClubs.map((id) => clubs[id]?.[0]).filter(Boolean);
  const count = trackedIds.length;
  return (
    <section className="start-clubs card">
      <div className="picker-heading">
        <div>
          <span className="kicker">
            <Star size={14} fill="currentColor" /> Welcome to Ludos
          </span>
          <h1>Which clubs do you follow?</h1>
          <p>
            Pick your teams to see their next match, latest score and league
            position.
          </p>
        </div>
        <SearchBox label="Find your club" query={query} onChange={search} />
      </div>
      <div className="club-grid" data-more={more || filtering}>
        {choices.slice(0, 12).map((team) => {
          const selected = trackedIds.includes(team.id);
          return (
            <Action
              key={team.id}
              aria-label={team.name}
              aria-description={coverage(team)}
              aria-pressed={selected}
              tooltip={(selected ? "Unfollow " : "Follow ") + team.name}
              onClick={() => track(team.id)}
            >
              <ClubCrest team={team} size={30} />
              <span>
                {team.name}
                <small>{coverage(team)}</small>
              </span>
              <Star size={15} fill={selected ? "currentColor" : "none"} />
            </Action>
          );
        })}
      </div>
      {filtering && !choices.length && (
        <p role="status">No matching clubs. Try a different name.</p>
      )}
      <div className="picker-actions">
        {!filtering && !more && (
          <Action className="more-popular" onClick={() => expand(true)}>
            More clubs <ChevronDown size={15} />
          </Action>
        )}
        <Action className="browse-clubs" onClick={openPicker}>
          Browse all clubs <ArrowRight size={15} />
        </Action>
        <Action
          className={count ? "finish-picker" : "skip-picker"}
          onClick={finish}
        >
          {count ? (
            <>
              See my matchday ({count}) <ArrowRight size={16} />
            </>
          ) : (
            "Just exploring"
          )}
        </Action>
      </div>
    </section>
  );
}
