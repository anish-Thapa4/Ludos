import { tr } from "../utils/i18n.js";
import { useState } from "react";
import { EmptyState, Action, Dropdown } from "@anish-thapa4/forma";
import {
  Search as EmptyIcon,
  ArrowRight,
  ChevronDown,
  Star,
} from "lucide-react";
import { coverage, clubGroups } from "../utils/clubs.js";
import { ClubCrest } from "./ClubCrest.jsx";
import { SearchBox } from "./SearchBox.jsx";

import "../styles/ClubPicker.css";

/**
 * Interactive club selection grid used during first-visit onboarding and empty My Clubs states.
 * Supports search, featured popular clubs, or browsing grouped by league.
 * @param props
 */
export function ClubPicker({
  clubs,
  trackedIds,
  track,
  finish,
  openPicker,
  clubSearchOrder,
  personal,
}) {
  const [query, search] = useState("");
  const [more, expand] = useState(false);
  const filtering = !!query.trim();
  const [league, chooseLeague] = useState("");
  const groups = clubGroups(clubs, query, clubSearchOrder);
  const byLeague = clubSearchOrder === "league" && !filtering;
  const group =
    (byLeague && groups.find(([label]) => label === league)) || groups[0];
  const choices = filtering
    ? groups.flatMap(([, teams]) => teams)
    : (group?.[1] ?? []);
  const Heading = personal ? "h2" : "h1";
  const count = trackedIds.length;
  return (
    <section className="start-clubs card">
      <div className="picker-heading">
        <div>
          <span className="kicker">
            <Star size={14} fill="currentColor" />{" "}
            {personal ? tr("Your matchday") : tr("Welcome to Ludos")}
          </span>
          <Heading>
            {personal
              ? tr("Who do you support?")
              : tr("Which clubs do you follow?")}
          </Heading>
          <p>
            {personal
              ? tr(
                  "Star a club to bring its fixtures, cup ties and form into one calendar.",
                )
              : tr(
                  "Pick your teams to see their next match, latest score and league position.",
                )}
          </p>
        </div>
        <SearchBox
          label={tr("Find your club")}
          query={query}
          onChange={search}
        />
      </div>
      {byLeague && group && (
        <Dropdown
          label="Browse by league"
          values={groups.map(([name]) => name)}
          value={group[0]}
          onChange={chooseLeague}
        />
      )}
      <div className="club-grid" data-more={more || filtering}>
        {choices.map((team) => {
          const selected = trackedIds.includes(team.id);
          return (
            <Action
              key={team.id}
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
        <EmptyState
          icon={<EmptyIcon size={24} />}
          title={tr("No matching clubs. Try a different name.")}
        />
      )}
      <div className="picker-actions">
        {!filtering && !more && choices.length > 6 && (
          <Action className="more-popular" onClick={() => expand(true)}>
            {tr("More clubs")} <ChevronDown size={15} />
          </Action>
        )}
        <Action
          id="track-club"
          className={personal ? "finish-picker" : "browse-clubs"}
          onClick={openPicker}
        >
          {personal ? tr("Track a club") : tr("Browse all clubs")}{" "}
          <ArrowRight size={15} />
        </Action>
        {!personal && (
          <Action
            className={count ? "finish-picker" : "skip-picker"}
            onClick={finish}
          >
            {count ? (
              <>
                {tr("See my matchday")} ({count}) <ArrowRight size={16} />
              </>
            ) : (
              tr("Just exploring")
            )}
          </Action>
        )}
      </div>
    </section>
  );
}
