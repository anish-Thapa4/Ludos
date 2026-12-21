import { domestic, leagueOptions } from "../data/competitions.mjs";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { Dropdown } from "../components/Dropdown.jsx";
import { useState } from "react";
import { Accordion } from "@anish-thapa4/forma";
import { statLabels, statDefinitions } from "../utils/football.js";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../components/KnockoutGuide.jsx";

import {questions} from "../data/content.mjs";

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
        In the five domestic leagues here, clubs play each other home and away.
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
          options={leagueOptions.filter((option) =>
            domestic.includes(option.id),
          )}
        />
        <QualificationLegend table={data[league].table} places />
      </section>
      <h2>European competitions</h2>
      <p>
        Each competition has a 36-club league phase. Clubs face eight opponents
        in the Champions League and Europa League, and six in the Conference
        League. In seasons before 2024–25, each competition began with eight
        groups of four.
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
