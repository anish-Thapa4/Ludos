import { useState, useEffect } from "react";
import { codes, competitionNames, leagues } from "../data/competitions.mjs";
import { fetchPlayers } from "../data/feeds.js";

function useFeeds(ids) {
  const [feeds, set] = useState({});
  const key = ids.filter((i) => !feeds[i]).join(",");
  useEffect(() => {
    if (!key) return;
    let active = true;
    Promise.all(
      key.split(",").map(async (id) => [id, await fetchPlayers(codes[id])]),
    ).then((entries) => {
      if (active) set((old) => ({ ...old, ...Object.fromEntries(entries) }));
    });
    return () => {
      active = false;
    };
  }, [key]);
  return feeds;
}

export default function Players({ trackedIds }) {
  const [index, choose] = useState(leagues[0]);
  const [mode, change] = useState("Goals");
  const feeds = useFeeds([index]);
  const field = mode.toLowerCase() + "Rank";
  const rows = feeds[index]
    ?.filter((p) => p[field])
    .sort((a, b) => a[field] - b[field])
    .slice(0, 20);
  return (
    <section className="card p-4 mt-4 player-board">
      <h2>Players</h2>
      <div className="flex flex-wrap gap-2 my-2">
        <select
          aria-label="Player competition"
          value={index}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {leagues.map((i) => (
            <option key={i} value={i}>
              {competitionNames[i]}
            </option>
          ))}
        </select>
        {["Goals", "Assists"].map((m) => (
          <button
            key={m}
            className={mode === m ? "pill on" : "pill"}
            aria-pressed={mode === m}
            onClick={() => change(m)}
          >
            {m}
          </button>
        ))}
      </div>
      {!rows ? (
        <p>Loading players…</p>
      ) : !rows.length ? (
        <p>No player data for this competition yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Team</th>
              <th>Apps</th>
              <th title="Goals">G</th>
              <th title="Assists">A</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} data-followed={trackedIds.includes(p.teamId)}>
                <td>{p[field]}</td>
                <td>{p.name}</td>
                <td>{p.team}</td>
                <td>{p.apps}</td>
                <td>{p.goals}</td>
                <td>{p.assists}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
