import { useMemo, useState } from "react";
import { Action, Loading } from "@anish-thapa4/forma";
import { codes } from "../data/competitions.mjs";
import { clubPath } from "../data/routes.mjs";
import { useArchive } from "../data/season.js";
import { useStored } from "../utils/useStored.js";
import { rows } from "../utils/season/standings.mjs";
import { tr } from "../utils/i18n.js";
import {
  cleanScenarios,
  eventKey,
  scenarioLimit,
} from "../utils/season/scenarioStorage.mjs";
import {
  fillSeason,
  personalScores,
  projectSeason,
  remainingGames,
} from "../utils/season/seasonScenarios.mjs";
import { Dropdown } from "./Dropdown.jsx";
import { ClubCrest } from "./ClubCrest.jsx";
import "../styles/SeasonScenarios.css";

function Estimate({ competition, saved, apply }) {
  const { feed, error, retry } = useArchive(
    codes.indexOf(competition.code),
    competition.year - 1,
  );
  const result = useMemo(() => {
    if (!feed) return;
    const games = remainingGames(competition);
    const next = fillSeason(competition, games, saved, feed.games);
    return {
      next,
      count: Object.keys(next).length - Object.keys(saved).length,
    };
  }, [feed, competition, saved]);
  if (error)
    return (
      <>
        <small>{tr("Fixtures unavailable")}</small>
        <Action className="pill" onClick={retry}>
          {tr("Retry")}
        </Action>
      </>
    );
  if (!result) return <Loading label={tr("Loading season…")} />;
  return (
    <>
      <small>
        {tr(
          "Fill blanks with the most likely outcome from the match preview model. It uses scoring rates from this season and the previous one.",
        )}
      </small>
      {result.count ? (
        <Action className="pill on" onClick={() => apply(result.next)}>
          {tr("Apply estimates")} · {result.count}
        </Action>
      ) : (
        <small>{tr("No estimates available")}</small>
      )}
    </>
  );
}

function SaveScenario({ scenarios, save, outcomes }) {
  const [title, setTitle] = useState("");
  const name = title.trim();
  const taken = scenarios.some((s) => s.name === name);
  if (scenarios.length >= scenarioLimit)
    return <small>{tr("Remove a scenario to save another.")}</small>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!taken && name) {
          save([...scenarios, { name, outcomes }]);
          setTitle("");
        }
      }}
    >
      <input
        aria-label={tr("Scenario name")}
        placeholder={tr("Scenario name")}
        required
        maxLength={32}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Action type="submit" className="pill" disabled={!name || taken}>
        {tr("Save")}
      </Action>
      {taken && <small role="status">{tr("Choose another name.")}</small>}
    </form>
  );
}

function Compare({ left, right, teams }) {
  const baseline = new Map(right.rows.map((row) => [row.id, row]));
  return (
    <>
      <div className="scenario-labels" role="status">
        <span>
          <b>A</b> {left.name} · {left.count}
        </span>
        <span>
          <b>B</b> {right.name}
          {right.count != null && " · " + right.count}
        </span>
      </div>
      <div
        className="scroll-list"
        role="region"
        tabIndex={0}
        aria-label={tr("Compare standings")}
      >
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{tr("Club")}</th>
              <th>{tr("Move")}</th>
              <th>A · {tr("Pts")}</th>
              <th>B · {tr("Pts")}</th>
            </tr>
          </thead>
          <tbody>
            {left.rows.map((row) => {
              const before = baseline.get(row.id);
              const move =
                (before.projectedRank ?? before.rank) - row.projectedRank;
              const team = teams.get(row.id);
              return (
                <tr key={row.id}>
                  <td>{row.projectedRank}</td>
                  <td>
                    <a className="sim-team" href={"./" + clubPath(team)}>
                      <ClubCrest team={team} size={20} />
                      <span>{row.name}</span>
                    </a>
                  </td>
                  <td>
                    {move ? (
                      <span className={move > 0 ? "sim-up" : "sim-down"}>
                        {move > 0 ? "↑" : "↓"}
                        {Math.abs(move)}
                      </span>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td>{row.pts}</td>
                  <td>{before.pts}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function SeasonScenarios({ competition, saved, store }) {
  const [raw, setScenarios] = useStored(
    "scenarios." + competition.year + "." + competition.code,
    [],
  );
  const [picks] = useStored("predictions", []);
  const [primary, choose] = useState("simulation");
  const [comparison, compare] = useState("actual");
  const [pending, setPending] = useState(null);
  const scenarios = cleanScenarios(raw);
  const games = remainingGames(competition);
  const outcomes = Object.fromEntries(
    games.flatMap((game) => {
      const key = eventKey(game);
      return saved[key] ? [[key, saved[key]]] : [];
    }),
  );
  const scores = useMemo(
    () => personalScores(competition, picks),
    [competition, picks],
  );
  const options = [
    { id: "simulation", name: tr("Simulation"), outcomes },
    { id: "personal", name: tr("My picks"), scores },
    ...scenarios.map((s) => ({
      id: "saved:" + s.name,
      name: tr("Saved") + " · " + s.name,
      outcomes: s.outcomes,
      snapshot: s,
    })),
  ];
  const left = options.find((s) => s.id === primary) ?? options[0];
  const action = pending?.id === left.id ? pending.action : null;
  const request = (action) =>
    setPending(action ? { id: left.id, action } : null);
  const others = [
    { id: "actual", name: tr("Current table") },
    ...options.filter((s) => s !== left),
  ];
  const right = others.find((s) => s.id === comparison) ?? others[0];
  const project = (item) => ({
    ...item,
    ...projectSeason(competition, games, item.outcomes, item.scores),
  });
  const first = project(left);
  const second =
    right.id === "actual"
      ? { ...right, rows: rows(competition.table) }
      : project(right);
  function select(id) {
    request(null);
    choose(id);
    if (id === comparison) compare("actual");
  }
  function replace(next) {
    store(next);
    select("simulation");
  }
  return (
    <section className="season-scenarios">
      <small>
        {tr("Future fixtures across all weeks")} · {games.length}
      </small>
      <div className="scenario-pickers">
        <Dropdown
          label="A"
          value={left.id}
          options={options}
          onChange={select}
        />
        <Dropdown
          label="B"
          value={right.id}
          options={others}
          onChange={compare}
        />
      </div>
      <small>
        {tr(
          "Arrows show rank changes from B to A. Simulations use one-goal wins or 0–0. Personal picks keep exact scores.",
        )}
      </small>
      {action ? (
        <div className="scenario-actions" key={left.id}>
          {action === "estimates" ? (
            <Estimate
              competition={competition}
              saved={outcomes}
              apply={replace}
            />
          ) : (
            <>
              <small>
                {tr(
                  action === "remove"
                    ? "Remove saved scenario?"
                    : "Replace your simulation for all weeks?",
                )}
              </small>
              <Action
                className="pill on"
                onClick={() => {
                  if (action === "remove") {
                    setScenarios(scenarios.filter((s) => s !== left.snapshot));
                    select("simulation");
                  } else replace(action === "reset" ? {} : left.outcomes);
                }}
              >
                {tr(
                  action === "remove"
                    ? "Remove"
                    : action === "reset"
                      ? "Reset"
                      : "Load scenario",
                )}
              </Action>
            </>
          )}
          <Action className="pill" onClick={() => request(null)}>
            {tr("Cancel")}
          </Action>
        </div>
      ) : left.id === "simulation" ? (
        <>
          <div className="scenario-actions">
            {first.count < games.length && (
              <Action className="pill" onClick={() => request("estimates")}>
                {tr("Fill with estimates")}
              </Action>
            )}
            {first.count > 0 && (
              <Action className="pill" onClick={() => request("reset")}>
                {tr("Reset all weeks")}
              </Action>
            )}
          </div>
          {first.count > 0 && (
            <SaveScenario
              scenarios={scenarios}
              outcomes={outcomes}
              save={(next) => {
                setScenarios(next);
                select("saved:" + next.at(-1).name);
              }}
            />
          )}
        </>
      ) : left.snapshot ? (
        <div className="scenario-actions">
          <Action className="pill" onClick={() => request("load")}>
            {tr("Load scenario")}
          </Action>
          <Action className="pill" onClick={() => request("remove")}>
            {tr("Remove")}
          </Action>
        </div>
      ) : (
        <a href="./my-clubs/?view=predictions" className="pill">
          {tr("Season predictions")}
        </a>
      )}
      <Compare
        left={first}
        right={second}
        teams={new Map(competition.table.map((team) => [team.id, team]))}
      />
    </section>
  );
}
