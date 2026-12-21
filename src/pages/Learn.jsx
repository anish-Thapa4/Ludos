import { domestic, leagueOptions } from "../data/competitions.mjs";
import { Action as FormaAction } from "@anish-thapa4/forma";
import { Dropdown } from "../components/Dropdown.jsx";
import { useState } from "react";
import { Accordion } from "@anish-thapa4/forma";
import { statLabels, statDefinitions } from "../utils/football.js";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../components/KnockoutGuide.jsx";

import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  ListOrdered,
  Trophy,
  MapPin,
} from "lucide-react";
import { competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import "./learn.css";
import { questions } from "../data/content.mjs";

function ScoreExample() {
  const [home, setHome] = useState(2);
  const [away, setAway] = useState(1);
  const diff = home - away;
  return (
    <section className="card score-example">
      <h2>Try a score</h2>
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
      <div className="score-outcome" aria-live="polite">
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

// A passing move drawn on a coaching board.
function TacticsBoard() {
  return (
    <svg className="tactics-board" viewBox="0 0 420 270" aria-hidden="true">
      <defs>
        <pattern
          id="stripes"
          width="80"
          height="270"
          patternUnits="userSpaceOnUse"
        >
          <rect width="40" height="270" fill="#fff" opacity=".045" />
        </pattern>
      </defs>
      <rect x="2" y="2" width="416" height="266" rx="14" fill="url(#stripes)" />
      <g fill="none" stroke="#ffffff8c" strokeWidth="2">
        <rect x="2" y="2" width="416" height="266" rx="14" />
        <path d="M210 2V268M2 56H68V214H2M2 99H26V171H2M418 56H352V214H418M418 99H394V171H418" />
        <circle cx="210" cy="135" r="38" />
        <path d="M68 106Q94 135 68 164M352 106Q326 135 352 164" />
      </g>
      {[
        [44, 128],
        [118, 50],
        [119, 202],
        [176, 149],
        [254, 79],
        [306, 184],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="11"
          fill="white"
          stroke="#322f56"
          strokeWidth="3"
        />
      ))}
      {[
        [103, 111],
        [187, 55],
        [242, 193],
        [306, 100],
        [374, 144],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M-7-7L7 7M-7 7L7-7"
          stroke="#ffcf85"
          strokeLinecap="round"
          strokeWidth="5"
        />
      ))}
      <g
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          className="pass-line"
          strokeDasharray="5 9"
          d="M128 192Q138 173 164 156M188 141Q226 121 247 92M265 90Q305 130 304 166M322 181Q374 180 411 151"
        />
        <path d="M151 154L164 156L158 168M235 95L247 92L249 105M295 157L304 166L313 155M398 150L411 151L407 164" />
      </g>
    </svg>
  );
}

export function Learn({ data }) {
  const [league, setLeague] = useState(0);
  return (
    <article className="learn">
      <header className="learn-hero card">
        <div>
          <span className="learn-label">
            <BookOpen size={16} /> The Ludos guide
          </span>
          <h1>Football basics</h1>
          <p>
            Two teams, 11 players each. A goal counts when the whole ball
            crosses the line between the posts and under the bar without an
            offence. Score more than your opponent to win.
          </p>
        </div>
        <TacticsBoard />
      </header>
      <div className="learn-grid">
        <div className="learn-column">
          <ScoreExample />
          <section className="learn-module card">
            <h2>
              <BookOpen /> Watching a match
            </h2>
            <Accordion
              items={questions.map(([title, answer]) => ({
                title,
                content: <p>{answer}</p>,
              }))}
            />
          </section>
          <section className="learn-module card">
            <h2>
              <Trophy /> European competitions
            </h2>
            <p>
              In the league phase, 36 clubs share one table. Each plays eight
              opponents in the Champions League and Europa League, or six in the
              Conference League. Before 2024–25, clubs started in eight groups
              of four.
            </p>
            <KnockoutGuide />
            <a href={competitionPath(4, current, true)}>
              Explore the knockout bracket <ArrowRight size={15} />
            </a>
          </section>
        </div>
        <div className="learn-column">
          <section className="learn-module card">
            <h2>
              <ListOrdered /> Reading the table
            </h2>
            <p>
              In the five domestic leagues, clubs face each other home and away.
              The team with the most points wins. Tie-breakers vary by league.
            </p>
            <dl className="learn-glossary">
              {statLabels.map((label, i) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{statDefinitions[i]}</dd>
                </div>
              ))}
            </dl>
            <div className="form-example">
              <span className="form">
                {["W", "D", "L", "W", "W"].map((r, i) => (
                  <i key={i} className={r}>
                    {r}
                  </i>
                ))}
              </span>
              <small>
                Read form from left to right. The latest result is on the right.
              </small>
            </div>
          </section>
          <section className="learn-module card">
            <h2>
              <MapPin /> Where each finish leads
            </h2>
            <p>
              High finishes can earn a place in Europe. Relegation sends a club
              down a division. A play-off can decide who stays up. Cup results
              can change qualifying places.
            </p>
            <Dropdown
              label="League places"
              value={league}
              onChange={setLeague}
              options={leagueOptions.filter((option) =>
                domestic.includes(option.id),
              )}
            />
            <QualificationLegend
              key={league}
              table={data[league].table}
              places
            />
            <a href={competitionPath(league, current)}>
              See the full table <ArrowRight size={15} />
            </a>
          </section>
        </div>
      </div>
      <a
        className="laws-link"
        target="_blank"
        rel="noopener noreferrer"
        href="https://www.theifab.com/laws/latest/"
      >
        Explore the official Laws of the Game <ArrowUpRight size={16} />
      </a>
    </article>
  );
}
