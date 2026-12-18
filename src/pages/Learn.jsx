import { Action as FormaAction } from "@anish-thapa4/forma";
import { Dropdown } from "../components/Dropdown.jsx";
import { useState } from "react";
import { Accordion } from "@anish-thapa4/forma";
import {
  competitionNames,
  statLabels,
  statDefinitions,
} from "../utils/football.js";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../components/KnockoutGuide.jsx";

const questions = [
  [
    "Who does what on the pitch?",
    "The goalkeeper protects the goal and can use their hands inside their own penalty area. Defenders break up attacks, midfielders link play and forwards look for goals. A 4–3–3 means four defenders, three midfielders and three forwards, plus the keeper.",
  ],
  [
    "Why does the clock go past 90?",
    "Each half lasts 45 minutes. The referee adds time for delays such as injuries and substitutions. A goal at 90+3′ came three minutes into second-half stoppage time.",
  ],
  [
    "When is a player offside?",
    "Freeze the action when a teammate plays the ball. An attacker in the opposing half is in an offside position if nearer the goal line than both the ball and the second-last opponent. Level is fine. The referee penalises involvement in play, such as receiving the pass or blocking the keeper’s view. You can’t be offside directly from a throw-in, goal kick or corner.",
  ],
  [
    "What happens after a foul?",
    "A trip usually earns a direct free kick, which can go straight into goal. If a defender commits that offence inside their own penalty area, the other team takes a penalty from 11 metres. An indirect free kick needs another touch before a goal can count.",
  ],
  [
    "What do yellow and red cards mean?",
    "Yellow is a caution. A second yellow in the same match or a straight red sends a player off. A team that loses a player on the pitch this way plays short.",
  ],
  [
    "Who gets the ball when it goes out?",
    "Across the sideline, the team that didn’t touch it last takes a throw-in. Across the goal line without a goal, a defender’s last touch gives the attackers a corner. An attacker’s last touch gives the defenders a goal kick.",
  ],
  [
    "How does a cup tie work?",
    "The winner advances. In a two-leg tie, add both scores from each club’s perspective. Win 2–0 and lose 1–0 and you advance 2–1 on aggregate. Depending on the competition, a tie can go to extra time (two 15-minute halves) or a penalty shootout.",
  ],
];

function ScoreExample() {
  const [home, setHome] = useState(2);
  const [away, setAway] = useState(1);
  const diff = home - away;
  return (
    <section className="card p-4">
      <h3>Try a score</h3>
      <small>Change either side to see how league points work.</small>
      <div className="my-4 grid grid-cols-2 divide-x divide-line">
        {[
          [home, setHome, "Home"],
          [away, setAway, "Away"],
        ].map(([goals, setGoals, label], i) => (
          <div key={label} className="text-center font-semibold">
            {label}
            <div className="flex items-center justify-center gap-2 my-2">
              <FormaAction
                className="circle disabled:opacity-30"
                aria-label={"Remove " + label + " goal"}
                disabled={!goals}
                onClick={() => setGoals(goals - 1)}
              >
                −
              </FormaAction>
              <b className="text-2xl tabular-nums">{goals}</b>
              <FormaAction
                className="circle disabled:opacity-30"
                aria-label={"Add " + label + " goal"}
                disabled={goals >= 9}
                onClick={() => setGoals(goals + 1)}
              >
                +
              </FormaAction>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-canvas p-3 text-center" aria-live="polite">
        <b>
          {!diff
            ? "Draw · 1 point each"
            : (diff > 0 ? "Home" : "Away") +
              " win · 3 points to the winner, 0 to the loser"}
        </b>
        <small>
          Home goal difference · {home} − {away} = {diff > 0 ? "+" : ""}
          {diff}
        </small>
      </div>
    </section>
  );
}

export function Learn({ data }) {
  const [league, setLeague] = useState(0);
  return (
    <>
      <h1>Football basics</h1>
      <p>
        Two teams start with 11 players each. A goal counts when the whole ball
        crosses the line between the posts and under the bar without an offence.
        Score more than your opponent to win.
      </p>
      <ScoreExample />
      <h2>Watching a match</h2>
      <div className="card px-4">
        <Accordion
          items={questions.map(([title, answer]) => ({
            title,
            content: <p className="leading-relaxed">{answer}</p>,
          }))}
        />
      </div>
      <h2>Reading the table</h2>
      <p>
        In the four domestic leagues here, clubs play each other home and away.
        Most points wins the title. Tie-breakers vary by league. Form reads from
        oldest to newest, with the latest result on the right.
      </p>
      <dl className="card grid sm:grid-cols-2 gap-3 p-4">
        {statLabels.map((label, i) => (
          <div key={label} className="flex gap-2">
            <dt className="w-8 font-bold">{label}</dt>
            <dd>{statDefinitions[i]}</dd>
          </div>
        ))}
      </dl>
      <h2>Where each finish leads</h2>
      <p>
        High finishes can earn a place in Europe. Relegation means moving down a
        division. A play-off decides who stays up. Cup results can change the
        qualifying places.
      </p>
      <section className="card p-4">
        <Dropdown
          label="League places"
          value={league}
          onChange={setLeague}
          options={competitionNames
            .slice(0, 4)
            .map((name, id) => ({ name, id }))}
        />
        <QualificationLegend table={data[league].table} places />
      </section>
      <h2>Champions League</h2>
      <p>
        Each of the 36 clubs faces eight different opponents. One shared table
        decides who reaches the knockout rounds.
      </p>
      <KnockoutGuide />
      <a
        className="inline-block mt-5 underline"
        target="_blank"
        rel="noopener noreferrer"
        href="https://www.theifab.com/laws/latest/"
      >
        Explore the official Laws of the Game
      </a>
    </>
  );
}
