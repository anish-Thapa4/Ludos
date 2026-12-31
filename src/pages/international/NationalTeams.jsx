import { nationalTeams } from "../../data/nationalTeams.mjs";
import { useState } from "react";
import { Action, Badge, EmptyState } from "@anish-thapa4/forma";
import { ChevronRight, Star, Trophy } from "lucide-react";
import { Dropdown } from "../../components/Dropdown.jsx";
import { Tabs } from "../../components/Tabs.jsx";
import { tr } from "../../utils/i18n.js";
import { Fixtures, sides, groupTitle } from "./Fixtures.jsx";
import { useNations } from "./useNations.js";
import { CountryFlag } from "../../components/CountryFlag.jsx";
import { schedule, standings, name, rounds } from "./schedule.js";
import "./layout.css";
import { worldLabel, isWorld, groupPath } from "./editions.js";
const codes = [...nationalTeams];
export default function NationalTeams({ hour12 }) {
  const { followed: saved, toggle } = useNations();
  const available = codes
    .filter((id) => !saved.includes(id))
    .sort((a, b) => name(a).localeCompare(name(b)));
  const [selection, select] = useState("");
  const filter = saved.includes(selection) ? selection : "";
  const [chosen, setPast] = useState(null);
  const [competition, setCompetition] = useState("");
  const teamGames = schedule.filter((g) =>
    sides(g).some((id) => (filter ? id === filter : saved.includes(id))),
  );
  const availableCompetitions = [
    ...new Set(teamGames.map((g) => g.competition)),
  ];
  const scope = availableCompetitions.includes(competition) ? competition : "";
  const selectedGames = teamGames.filter(
    (g) => !scope || g.competition === scope,
  );
  const past =
    chosen ??
    Number(selectedGames.length > 0 && selectedGames.every((g) => g.result));
  const games = selectedGames.filter(
    (g) => Boolean(g.result) === Boolean(past),
  );
  if (past) games.reverse();
  return (
    <div className="national">
      <div className="national-grid nation-dashboard">
        <section className="card national-card">
          <h2>
            {tr("National teams")}
            <Badge>{saved.length}</Badge>
          </h2>
          {available.length > 0 && (
            <Dropdown
              label="Follow a national team"
              options={[
                { id: "", name: "Follow a national team" },
                ...available.map((id) => ({ id, name: name(id) })),
              ]}
              value=""
              onChange={(id) => {
                if (id) {
                  toggle(id);
                  setCompetition("");
                  select("");
                  setPast(null);
                }
              }}
            />
          )}
          {saved.length === 0 && (
            <p>
              {tr("Follow teams to see their fixtures and results together.")}
            </p>
          )}
          <div className="nation-scroll">
            {saved.map((id) => {
              const { group, points, rank, edition } = standings[id];
              return (
                <div key={id} className="nation-saved">
                  <Action
                    className="pill on"
                    aria-label={tr("Unfollow") + " " + name(id)}
                    tooltip={tr("Unfollow")}
                    onClick={() => {
                      toggle(id);
                      setCompetition("");
                      setPast(null);
                      if (selection === id) select("");
                    }}
                  >
                    <Star size={16} fill="currentColor" />
                  </Action>
                  <a href={groupPath(standings[id]) + "&team=" + id}>
                    <span>
                      <b>
                        <CountryFlag code={id} /> {name(id)}
                      </b>
                      <small>
                        {isWorld(edition)
                          ? worldLabel(edition)
                          : "Nations League"}
                        {group && (
                          <>
                            {" "}
                            · {groupTitle(group)} · #{rank} · {points}{" "}
                            {tr("Pts")}
                          </>
                        )}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </a>
                </div>
              );
            })}
            <a className="nation-link" href="./international/">
              <Trophy size={16} />
              Nations League 2026–27 <ChevronRight size={16} />
            </a>
            <a
              className="nation-link"
              href="./international/?edition=euro-2028"
            >
              EURO 2028 · {tr("Qualifiers")} <ChevronRight size={16} />
            </a>
            <a
              className="nation-link"
              href="./international/?edition=world-2026"
            >
              {worldLabel("world-2026")} <ChevronRight size={16} />
            </a>
            <a
              className="nation-link"
              href="./international/?edition=qual-uefa"
            >
              {tr("World Cup qualifiers")} <ChevronRight size={16} />
            </a>
          </div>
        </section>
        <section className="card national-card">
          <h2>
            {tr("Schedule")}
            <Badge>{games.length}</Badge>
          </h2>
          <Tabs
            label="Schedule"
            items={["Up next", "Past games"]}
            value={past}
            onChange={setPast}
          />
          {saved.length > 1 && (
            <Dropdown
              label="National team"
              options={[
                { id: "", name: "All teams" },
                ...saved.map((id) => ({ id, name: name(id) })),
              ]}
              value={filter}
              onChange={(v) => {
                select(v);
                setPast(null);
              }}
            />
          )}
          {availableCompetitions.length > 1 && (
            <Dropdown
              label="Competition"
              value={scope}
              options={[
                { id: "", name: "All competitions" },
                ...availableCompetitions.map((id) => ({ id, name: id })),
              ]}
              onChange={(value) => {
                setCompetition(value);
                setPast(null);
              }}
            />
          )}
          {games.length ? (
            <div className="nation-scroll">
              <Fixtures {...{ games, hour12, name }} rounds={rounds} />
            </div>
          ) : (
            <EmptyState
              icon={<Star size={22} />}
              title={tr(
                !saved.length
                  ? "Follow a national team"
                  : past
                    ? "No past games"
                    : "No upcoming matches",
              )}
            />
          )}
        </section>
      </div>
    </div>
  );
}
