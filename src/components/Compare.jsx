import { HeadToHead } from "./HeadToHead.jsx";
import { useEffect, useState } from "react";
import { Share } from "./Season.jsx";
import { competitionNames, date, formatPosition } from "../utils/football.js";
import { involves, nextGame, scheduleFor } from "../utils/matchday.mjs";
import { seasonStory } from "../utils/season.mjs";
import { trackEvent } from "../utils/analytics.mjs";

const seen = new Set();
export default function Compare({ clubs, data, saved, shared }) {
  const [selection, select] = useState(shared);
  const pair =
    selection?.length === 2 && selection.every((id) => clubs[id])
      ? selection
      : saved.slice(0, 2);
  const key = [...pair].sort().join("-");
  useEffect(() => {
    if (!seen.has(key)) {
      seen.add(key);
      trackEvent("compare_view");
    }
  }, [key]);
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("compare")) {
      url.searchParams.delete("compare");
      history.replaceState(history.state, "", url);
    }
  }, []);
  const options = [...new Set([...saved, ...shared])];
  const games = scheduleFor(data, pair);
  const columns = pair.map((id, index) => {
    const team = clubs[id][0];
    const feed = data[team.leagueIndex];
    const next = nextGame(
      games.filter((g) => involves(g, id)),
      Date.now(),
    );
    return [
      <select
        className="w-full"
        key="club"
        aria-label={index ? "Second club" : "First club"}
        value={id}
        onChange={(e) => select(pair.with(index, e.target.value))}
      >
        {options.map((option) => (
          <option
            key={option}
            value={option}
            disabled={pair[1 - index] === option}
          >
            {clubs[option][0].name}
          </option>
        ))}
      </select>,
      <span key="standing">
        {competitionNames[team.leagueIndex]}
        <br />
        {formatPosition(team.stats[0])} · {team.stats[8]} pts
      </span>,
      team.form?.join(" ") || "—",
      next
        ? date(next.date) +
          " · " +
          (next.teams[0].id === id ? "Home vs " : "Away at ") +
          next.teams.find((t) => t.id !== id).name
        : "—",
      (!feed.file && seasonStory(feed.table, feed.games, id).streak) || "—",
    ];
  });
  return (
    <section className="card p-4 mt-4 club-compare">
      <h2>Compare</h2>
      {[
        "Clubs",
        "Position and points",
        "Form",
        "Next fixture",
        "Season streak",
      ].map((label, i) => (
        <div key={label}>
          <h3 className={i ? "kicker" : "sr-only"}>{label}</h3>
          <div className="grid grid-cols-2 gap-3 my-2 break-words">
            {columns.map((col, j) => (
              <div key={j}>{col[i]}</div>
            ))}
          </div>
        </div>
      ))}
      <HeadToHead data={data} teams={pair.map((id) => clubs[id][0])} />
      <Share path={"my-clubs/?compare=" + pair.join("-")} />
    </section>
  );
}
