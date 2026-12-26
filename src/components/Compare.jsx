import { tr } from "../utils/i18n.js";
import { Badge } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import { FormGuide } from "./FormGuide.jsx";
import { HeadToHead } from "./HeadToHead.jsx";
import { useEffect, useState } from "react";
import { Share } from "./Season.jsx";
import { competitionNames, date, formatPosition } from "../utils/football.js";
import { involves, nextGame, scheduleFor } from "../utils/matchday.mjs";
import { seasonStory } from "../utils/season/story.mjs";
import { trackEvent } from "../utils/appEvents.js";

const seen = new Set();
/**
 * Side-by-side comparison card for two clubs covering standings, form, season streak, next match, and head-to-head.
 * Strips `?compare=` from the URL after hydrating a shared link and records `compare_view` once per pair per session.
 * @param props
 */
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
  const options = [...new Set([...saved, ...shared])].map((id) => clubs[id][0]);
  const games = scheduleFor(data, pair);
  const teams = pair.map((id) => clubs[id][0]);
  const columns = teams.map((team, index) => {
    const { id, leagueIndex } = team;
    const feed = data[leagueIndex];
    const next = nextGame(
      games.filter((g) => involves(g, id)),
      Date.now(),
    );
    const streak = !feed.file && seasonStory(feed.table, feed.games, id).streak;
    return [
      <div className="compare-picker" key="picker">
        <ClubCrest team={team} size={38} />
        <Dropdown
          label={index ? "Second club" : "First club"}
          value={id}
          options={options}
          onChange={(value) =>
            select(
              value === pair[1 - index]
                ? [...pair].reverse()
                : pair.with(index, value),
            )
          }
        />
      </div>,
      <div key="standing">
        <strong>{formatPosition(team.stats[0])}</strong> · {team.stats[8]} pts
        <small>{competitionNames[leagueIndex]}</small>
      </div>,
      team.form?.length ? <FormGuide key="form" team={team} /> : "—",
      streak ? <Badge key="streak">{streak}</Badge> : "—",
      next ? (
        <div key="next">
          <strong>{next.teams.find((t) => t.id !== id).name}</strong>
          <small>
            {next.teams[0].id === id ? tr("Home") : tr("Away")} ·{" "}
            {date(next.date)}
          </small>
        </div>
      ) : (
        "—"
      ),
    ];
  });
  return (
    <section className="card p-4 club-compare">
      <div className="flex items-center justify-between">
        <h2>{tr("Compare")}</h2>
        <Share
          pageType="compare"
          className="pill"
          path={"my-clubs/?compare=" + pair.join("-")}
        />
      </div>
      {[
        "Clubs",
        "Position and points",
        "Last five",
        "Season streak",
        "Next fixture",
      ].map((label, i) => (
        <div key={label} className="compare-row">
          <h3 className={i ? "kicker" : "sr-only"}>{tr(label)}</h3>
          <div className="grid grid-cols-2 gap-3 break-words">
            {columns.map((col, j) => (
              <div className="min-w-0" key={j}>
                {col[i]}
              </div>
            ))}
          </div>
        </div>
      ))}
      <HeadToHead data={data} teams={teams} />
    </section>
  );
}
