import { useState } from "react";
import { Action } from "@anish-thapa4/forma";
import { Dropdown } from "../../components/Dropdown.jsx";
import { MatchButton } from "../../components/MatchButton.jsx";
import { downloadFile } from "../../components/CalendarExport.jsx";
import { current } from "../../data/season.js";
import { calendar } from "../../utils/calendar.mjs";
import { date, time } from "../../utils/football.js";
import { gameKey, score } from "../../utils/matchday.mjs";
import { tr } from "../../utils/i18n.js";
import { confirmed, itinerary, recap, turnarounds } from "./brief.mjs";
import "./brief.css";

const title = (g) => g.teams.map((t) => t.name).join(" – ");
function ViewingPlan({ games, now, hour12 }) {
  const [gap, setGap] = useState(0);
  const [anchor, choose] = useState("");
  const selected = itinerary(games, now, anchor, gap);
  const options = games
    .filter((g) => confirmed(g, now))
    .map((g) => ({
      id: gameKey(g),
      name: title(g) + " · " + time(g.date, hour12),
    }));
  if (!selected.length) return null;
  return (
    <section>
      <h3>
        {tr("Viewing plan")} · {selected.length} / {options.length}
      </h3>
      <small>
        {tr(
          "Watch as many complete matches as possible around your priority match. We allow two hours when no end time is listed.",
        )}
      </small>
      <div className="plan-choices">
        <Dropdown
          label="Priority match"
          options={[{ id: "", name: "No priority" }, ...options]}
          value={options.some((o) => o.id === anchor) ? anchor : ""}
          onChange={choose}
        />
        <Dropdown
          label="Break between matches"
          options={[0, 15, 30, 60].map((n) => ({
            id: n,
            name: tr("Break") + " · " + n + " min",
          }))}
          value={gap}
          onChange={setGap}
        />
      </div>
      {selected.map((g) => (
        <MatchButton className="plan-story" game={g} key={gameKey(g)}>
          <b>{time(g.date, hour12)}</b> {title(g)}
        </MatchButton>
      ))}
      <Action
        className="pill on"
        onClick={() =>
          downloadFile(
            calendar(selected, null, current, document.baseURI, now).text,
            "ludos-matchday.ics",
          )
        }
      >
        {tr("Download .ics")} · {selected.length}
      </Action>
      <small>{tr("Confirmed kickoffs only · 15-minute alerts")}</small>
    </section>
  );
}

export default function Brief({ games, schedule, now, hour12, hide }) {
  const summary = recap(games);
  const quick = hide ? [] : turnarounds(schedule, games);
  const upcoming = games.some((g) => confirmed(g, now));
  return (
    <div className="card day-brief">
      {!hide && summary.games > 0 && (
        <section>
          <h3>
            {tr("Matchday recap")} · {summary.games} {tr("FT")}
          </h3>
          <dl>
            {[
              ["goals", "Goals"],
              ["home", "Home wins"],
              ["draw", "Draws"],
              ["away", "Away wins"],
            ].map(([key, label]) => (
              <div key={key}>
                <dt>{tr(label)}</dt>
                <dd>{summary[key]}</dd>
              </div>
            ))}
          </dl>
          {summary.max > 0 && (
            <>
              <small>{tr("Most goals")}</small>
              {summary.high.map((g) => (
                <MatchButton className="plan-story" key={gameKey(g)} game={g}>
                  {title(g)} <b>{score(g)}</b>
                </MatchButton>
              ))}
            </>
          )}
          <small>
            {tr(
              "Final scores excluding shootouts. Home and away follow the fixture listing.",
            )}
          </small>
        </section>
      )}
      {upcoming && <ViewingPlan {...{ games, now, hour12 }} />}
      {quick.length > 0 && (
        <section>
          <h3>{tr("Quick turnarounds")}</h3>
          <small>
            {tr(
              "Up to 72 hours between listed kickoffs across all available competitions. Select a club to see its previous match.",
            )}
          </small>
          {quick.map(({ game, team, hours, previous }) => (
            <MatchButton
              className="plan-story"
              key={team.id + gameKey(game)}
              game={previous}
            >
              <span>
                {team.name}
                <small>
                  {date(previous.date)} · {previous.competition}
                </small>
              </span>
              <b>
                {Number(hours.toFixed(1)).toLocaleString(
                  document.documentElement.lang,
                )}{" "}
                h
              </b>
            </MatchButton>
          ))}
        </section>
      )}
      {!upcoming && !quick.length && (hide || !summary.games) && (
        <small>
          {tr(
            hide && summary.games
              ? "Show scores to see the recap."
              : "No confirmed future kickoffs or final scores.",
          )}
        </small>
      )}
    </div>
  );
}
