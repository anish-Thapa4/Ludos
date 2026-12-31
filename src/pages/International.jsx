import { CountryFlag } from "../components/CountryFlag.jsx";
import { nationalTeams } from "../data/nationalTeams.mjs";
import { lazy, Suspense, useState, useEffect } from "react";
import "virtual:forma-reader.css";
import { useNations } from "./international/useNations.js";
import {
  Fixtures,
  local,
  sides,
  groupTitle,
} from "./international/Fixtures.jsx";
import { Badge, Loading, Action } from "@anish-thapa4/forma";
import { BookOpen, ChevronRight, Trophy, Star } from "lucide-react";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import { Dropdown } from "../components/Dropdown.jsx";
import { Tabs } from "../components/Tabs.jsx";
import { Share } from "../components/Season.jsx";
import { Sheet } from "../components/Sheet.jsx";
import "./international/layout.css";

const GameSheet = lazy(() => import("./international/GameSheet.jsx"));
const Squad = lazy(() =>
  import("./international/People.jsx").then((m) => ({ default: m.Squad })),
);
const Knockout = lazy(() => import("./international/Knockout.jsx"));
const editions = {
  "nations-2027": "2026–27",
  "nations-2025": "2024–25",
  "nations-2023": "2022–23",
  "euro-2024": "2024",
  "euro-2028": "2028",
  "euro-2020": "2020",
  "euro-2016": "2016",
};
const files = import.meta.glob("./international/*.json", { import: "default" });
const params = () => new URLSearchParams(location.search);
export default function International({ hour12 }) {
  const [edition, setEdition] = useState(() =>
    Object.hasOwn(editions, params().get("edition"))
      ? params().get("edition")
      : "nations-2027",
  );
  const [data, setData] = useState(null);
  const [attempt, retry] = useState(0);
  const euro = edition.startsWith("euro");
  const qualifying = edition === "euro-2028";
  useEffect(() => {
    let active = true;
    files["./international/" + edition + ".json"]()
      .then((value) => {
        if (active) setData(value);
      })
      .catch(() => {
        if (active) setData(false);
      });
    return () => {
      active = false;
    };
  }, [edition, attempt]);
  function change(next) {
    if (next === edition) return;
    history.replaceState(history.state, "", "?edition=" + next);
    setData(null);
    setEdition(next);
  }
  return (
    <article className="national">
      <header className="card national-head">
        <div>
          <span className="kicker">
            <Trophy size={15} /> UEFA · {editions[edition]}
          </span>
          <h1>
            {qualifying
              ? tr("European Qualifiers")
              : euro
                ? "EURO"
                : "Nations League"}
          </h1>
        </div>
        <div className="national-select">
          <Tabs
            label="Competition"
            items={["Nations League", "EURO"]}
            value={Number(euro)}
            onChange={(i) => change(i ? "euro-2024" : "nations-2027")}
          />
          <Dropdown
            label="Season"
            options={Object.entries(editions)
              .filter(([id]) => id.startsWith(euro ? "euro" : "nations"))
              .map(([id, name]) => ({
                id,
                name: id === "euro-2028" ? "2028 · " + tr("Qualifiers") : name,
              }))}
            value={edition}
            onChange={change}
          />
        </div>
      </header>
      {data === false ? (
        <Action
          className="pill"
          onClick={() => {
            setData(null);
            retry((x) => x + 1);
          }}
        >
          {tr("Retry")}
        </Action>
      ) : !data ? (
        <Loading label={tr("Loading season…")} />
      ) : (
        <Tournament
          key={edition}
          {...{ data, edition, euro, qualifying, hour12 }}
        />
      )}
    </article>
  );
}

function Tournament({ data, edition, euro, qualifying, hour12 }) {
  const groups = Object.keys(data.groups).sort();
  const finals = data.games.filter((g) => !g.group);
  const views = ["Groups", "Matches", ...(finals.length ? ["Knockout"] : [])];
  const [view, show] = useState(() =>
    Math.max(0, views.indexOf(params().get("stage"))),
  );
  const [division, limit] = useState(() =>
    !euro && ["A", "B", "C", "D"].includes(params().get("league"))
      ? params().get("league")
      : "A",
  );
  const { followed, toggle } = useNations();
  const [nation, open] = useState(() => {
    const code = params().get("team");
    return /^[A-Z]{3}$/.test(code) && Object.hasOwn(data.teams, code)
      ? code
      : null;
  });
  const [match, setMatch] = useState(() =>
    nation ? null : data.games.find((g) => g.id === params().get("game")),
  );
  const [person, setPerson] = useState(() =>
    nation && !qualifying ? params().get("person") : null,
  );
  const [teamTab, selectTab] = useState(person ? 1 : 0);
  const saved = followed.includes(nation);
  const name = (code) => local(data.teams[code]);
  const liveGroups = groups.filter((id) => euro || id.startsWith(division));
  const games = data.games.filter((g) => liveGroups.includes(g.group));
  const final = finals.find((g) => g.stage === "Final" && g.result);
  const winner = final && (final.pen || final.result);
  const champion = winner && sides(final)[Number(winner[1] > winner[0])];
  const stage = views[view];
  const path =
    "international/?edition=" +
    edition +
    "&stage=" +
    stage +
    (euro || view === 2 ? "" : "&league=" + division);
  useEffect(() => {
    history.replaceState(history.state, "", new URL(path, document.baseURI));
  }, [path]);
  const nationalGames = nation
    ? data.games.filter((g) => sides(g).includes(nation))
    : [];
  const context = { hour12, name, rounds: data.rounds, edition };
  const nations = Object.keys(data.teams)
    .filter(
      (k) => !/^[0-9]/.test(k) && data.games.some((g) => sides(g).includes(k)),
    )
    .sort((a, b) => name(a).localeCompare(name(b)));
  const grouped = Object.groupBy(games, (g) => g.stage);
  return (
    <>
      <div className="national-row">
        <Tabs label="Stage" items={views} value={view} onChange={show} />
        <Dropdown
          label="National team"
          options={[
            { id: "", name: "National team" },
            ...nations.map((id) => ({ id, name: name(id) })),
          ]}
          value={nation ?? ""}
          onChange={(id) => open(id || null)}
        />
      </div>
      {!euro && view !== 2 && (
        <div className="national-divisions">
          <b>{tr("League")}</b>
          {["A", "B", "C", "D"].map((key) => (
            <Action
              key={key}
              className={"pill" + (division === key ? " on" : "")}
              aria-pressed={division === key}
              onClick={() => limit(key)}
            >
              {key}
            </Action>
          ))}
        </div>
      )}
      <div className="national-row national-note">
        <span>
          {champion ? (
            <>
              <Trophy size={16} /> {tr("Winner")} · {name(champion)}
            </>
          ) : qualifying ? (
            tr(
              "The draw includes places decided by Nations League quarter-finals.",
            )
          ) : (
            tr("Select a team for its full schedule.")
          )}
        </span>
        <a href="./my-clubs/?view=nations">
          <Star size={15} />
          {tr("National teams")}
        </a>
        <Share key={path} path={path} />
      </div>
      {view === 2 ? (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <Knockout games={finals} edition={edition} context={context} />
        </Suspense>
      ) : (
        <div className="national-grid">
          {view === 0
            ? liveGroups.map((id) => (
                <Group
                  key={id}
                  id={id}
                  rows={data.groups[id]}
                  games={games.filter((g) => g.group === id)}
                  {...{ context, open }}
                />
              ))
            : Object.entries(grouped).map(([round, rows]) => (
                <section key={round} className="card national-card">
                  <h2>
                    {tr("Matchday") + " " + round}
                    <Badge>{rows.length}</Badge>
                  </h2>
                  <Fixtures games={rows} {...context} />
                </section>
              ))}
        </div>
      )}
      <footer className="national-row">
        <a href="./learn/#international">
          <BookOpen size={16} />
          {tr("How the tournaments work")}
        </a>
        <a href="./sources/">
          UEFA · {tr("Updated")}{" "}
          {date(data.updated + "T12:00:00", { dateStyle: "medium" })}
        </a>
      </footer>
      {match && (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <GameSheet game={match} close={() => setMatch(null)} {...context} />
        </Suspense>
      )}
      {nation && (
        <Sheet
          title={name(nation)}
          close={() => {
            open(null);
            selectTab(0);
            setPerson(null);
          }}
        >
          <div className="national national-team">
            <b>
              <CountryFlag code={nation} /> {euro ? "EURO" : "Nations League"} ·{" "}
              {editions[edition]}
            </b>
            <div className="national-row">
              {nationalTeams.has(nation) && (
                <Action
                  className={"pill" + (saved ? " on" : "")}
                  aria-pressed={saved}
                  onClick={() => toggle(nation)}
                >
                  <Star size={16} fill={saved ? "currentColor" : "none"} />
                  {tr(saved ? "Unfollow" : "Follow")}
                </Action>
              )}
              <a href="./my-clubs/?view=nations">
                {tr("My Clubs")} <ChevronRight size={16} />
              </a>
            </div>
            {!qualifying && (
              <Tabs
                label="National team"
                items={["Matches", "Players"]}
                value={teamTab}
                onChange={selectTab}
              />
            )}
            {teamTab ? (
              <Suspense fallback={<Loading label={tr("Loading players…")} />}>
                <Squad
                  games={nationalGames}
                  {...{ nation, edition, name, person }}
                />
              </Suspense>
            ) : (
              <Fixtures games={nationalGames} {...context} />
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}

function Group({ id, rows, games, open, context }) {
  const { name } = context;
  const members = [...new Set(games.flatMap(sides))];
  const [matches, showMatches] = useState(false);
  return (
    <section className="card national-card national-group">
      <h2>
        {groupTitle(id)}
        <Badge>{members.length}</Badge>
      </h2>
      <div className="group-table">
        {rows.length ? (
          <table aria-label={groupTitle(id)}>
            <thead>
              <tr>
                {["Team", "P", "W", "D", "L", "GD", "Pts"].map((key, i) => (
                  <th
                    key={key}
                    title={tr(
                      [
                        "Team",
                        "Matches played",
                        "Wins",
                        "Draws",
                        "Losses",
                        "Goal difference",
                        "Points",
                      ][i],
                    )}
                  >
                    {tr(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([code, played, w, d, l, gf, ga, pts], i) => (
                <tr key={code}>
                  <th scope="row">
                    <Action onClick={() => open(code)}>
                      <small>{i + 1}</small>
                      <CountryFlag code={code} size={18} />
                      <span>{name(code)}</span>
                    </Action>
                  </th>
                  {[played, w, d, l, (gf > ga ? "+" : "") + (gf - ga), pts].map(
                    (n, j) => (
                      <td key={j}>{n}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="national-draw">
            {members.map((code) =>
              /^\d/.test(code) ? (
                <span key={code}>{name(code)}</span>
              ) : (
                <Action key={code} onClick={() => open(code)}>
                  <CountryFlag code={code} /> {name(code)}
                  <ChevronRight size={15} />
                </Action>
              ),
            )}
          </div>
        )}
      </div>
      <Action
        className="national-round"
        aria-haspopup="dialog"
        onClick={() => showMatches(true)}
      >
        {tr("Matches")} · {games.length}
        <ChevronRight size={16} />
      </Action>
      {matches && (
        <Sheet
          title={groupTitle(id) + " · " + tr("Matches")}
          close={() => showMatches(false)}
        >
          <div className="national national-team">
            <Fixtures games={games} {...context} />
          </div>
        </Sheet>
      )}
    </section>
  );
}
