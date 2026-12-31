import { useState } from "react";
import { Award } from "lucide-react";
import { Action } from "@anish-thapa4/forma";
import { codes, competitionNames, domestic } from "../data/competitions.mjs";
import { competitionPath, clubPath } from "../data/routes.mjs";
import { date } from "../utils/football.js";
import { tr } from "../utils/i18n.js";
import {
  groupPicks,
  milestones,
  pickedStandings,
  predictionBias,
} from "../utils/season/pickReports.mjs";
import { Dropdown } from "./Dropdown.jsx";
import { Share } from "./Season.jsx";
import "../styles/PickReports.css";

function Achievements({ history }) {
  const badges = milestones(history);
  const earned = badges.filter(([, n, goal]) => n >= goal);
  return (
    <>
      <div className="pick-awards">
        {badges.map(([label, n, goal]) => (
          <div key={label}>
            <Award size={24} aria-hidden="true" />
            <b>{tr(label)}</b>
            <progress
              aria-label={tr(label)}
              value={Math.min(goal, n)}
              max={goal}
            />
            <span>
              {n >= goal ? tr("Earned") + " · " : ""}
              {n} / {goal}
            </span>
          </div>
        ))}
      </div>
      {earned.length > 0 && (
        <Share
          label="Share achievements"
          className="pill"
          message={[
            "Ludos · " + tr("Season predictions"),
            ...earned.map(([label, n]) => tr(label) + " · " + n),
          ].join("\n")}
        />
      )}
    </>
  );
}

function Groups({ history, by, renderPick }) {
  const [selected, select] = useState(null);
  const [limit, show] = useState(8);
  const groups = groupPicks(history, by);
  return (
    <>
      <small>
        {tr("Outcome accuracy")} · {tr("Select a row to review the scores.")}
      </small>
      {groups
        .slice(0, limit)
        .map(({ key, name, picks, accuracy, exact, points }) => (
          <div key={key}>
            <Action
              className="report-group"
              aria-expanded={selected === key}
              onClick={() => select(selected === key ? null : key)}
            >
              <b>
                {by === "Month"
                  ? date(name, { month: "long", year: "numeric" })
                  : by === "Confidence"
                    ? tr(name)
                    : name}
              </b>
              <b>{accuracy}%</b>
              <span className="report-rate" aria-hidden="true">
                <span style={{ width: accuracy + "%" }} />
              </span>
              <small>
                {tr("Picks")} · {picks.length}
                {" · "}
                {tr("Exact score")} · {exact}
                {" · "}
                {tr("Points")} · {points}
              </small>
            </Action>
            {selected === key && (
              <div className="report-details">{picks.map(renderPick)}</div>
            )}
          </div>
        ))}
      {groups.length > limit && (
        <Action className="pill" onClick={() => show(groups.length)}>
          {tr("Show all")} · {groups.length}
        </Action>
      )}
    </>
  );
}

function Bias({ history }) {
  return (
    <>
      <small>
        {tr("Positive gaps mean you predicted more than happened.")}
      </small>
      <table>
        <thead>
          <tr>
            {["Result", "My picks", "Actual", "Gap"].map((label) => (
              <th key={label}>{tr(label)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {predictionBias(history).map(
            ({ label, predicted, actual, difference }) => (
              <tr key={label}>
                <th scope="row">{tr(label)}</th>
                <td>{predicted}</td>
                <td>{actual}</td>
                <td>
                  {difference > 0 && "+"}
                  {difference}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </>
  );
}

function AlternateStandings({ history, feedFor }) {
  const leagues = domestic.filter((id) =>
    history.some((p) => p.code === codes[id]),
  );
  const [league, choose] = useState();
  if (!leagues.length)
    return (
      <small>{tr("Predict domestic league games to compare tables.")}</small>
    );
  const id = leagues.includes(league) ? league : leagues[0];
  const feed = feedFor(codes[id]);
  if (!feed) return <small>{tr("Fixtures unavailable")}</small>;
  const rows = pickedStandings(feed, history);
  return (
    <>
      <Dropdown
        label="League"
        value={id}
        options={leagues.map((id) => ({ id, name: competitionNames[id] }))}
        onChange={choose}
      />
      <small>
        {tr("Points from your completed picks only. Ranks appear in brackets.")}
      </small>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th>{tr("Club")}</th>
              <th aria-label={tr("Matches")}>{tr("P")}</th>
              <th>{tr("My picks")}</th>
              <th>{tr("Actual")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(
              ({ team, played, predicted, actual, rank, actualRank }) => (
                <tr key={team.id}>
                  <th scope="row">
                    {feed.archived ? (
                      team.name
                    ) : (
                      <a href={"./" + clubPath(team)}>{team.name}</a>
                    )}
                  </th>
                  <td>{played}</td>
                  <td>
                    {predicted} (#{rank})
                  </td>
                  <td>
                    {actual} (#{actualRank})
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      ) : (
        <small>{tr("No matching picks.")}</small>
      )}
      <a href={"./" + competitionPath(id, feed.year)}>
        {tr("League")} · {competitionNames[id]}
      </a>
    </>
  );
}

const reports = [
  "Achievements",
  "Month",
  "Clubs",
  "Competition",
  "Confidence",
  "Prediction bias",
  "My league table",
];

export default function PickReports({ history, feedFor, renderPick }) {
  const [report, choose] = useState(reports[0]);
  const scored = history.filter((p) => p.points != null);
  return (
    <section className="pick-reports">
      <a href="./learn/#predictions">{tr("Scoring your predictions")} →</a>
      <Dropdown
        label="Reports"
        options={reports.map((id) => ({ id, name: id }))}
        value={report}
        onChange={choose}
      />
      <small role="status">
        {tr("Scored picks")} · {scored.length}/{history.length}
      </small>
      {report === "Achievements" ? (
        <Achievements history={history} />
      ) : !scored.length ? (
        <small>
          {tr("Reports use finished matches with confirmed scores.")}
        </small>
      ) : report === "My league table" ? (
        <AlternateStandings history={scored} feedFor={feedFor} />
      ) : report === "Prediction bias" ? (
        <Bias history={scored} />
      ) : (
        <Groups
          key={report}
          by={report}
          history={scored}
          renderPick={renderPick}
        />
      )}
    </section>
  );
}
