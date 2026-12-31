// Interactive examples for the selected football lesson.
import { lazy, Suspense, useState } from "react";
import { Action, InlineTerm, PullQuote } from "@anish-thapa4/forma";
import { ArrowRight } from "lucide-react";
import { domestic, leagueOptions } from "../../data/competitions.mjs";
import { statLabels, statDefinitions } from "../../utils/football.js";
import { competitionPath } from "../../data/routes.mjs";
import { current } from "../../data/season.js";
import { Dropdown } from "../../components/Dropdown.jsx";
import { QualificationLegend } from "../../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../../components/KnockoutGuide.jsx";
import { MatchStory, Tactics, Restarts } from "../FootballGuide.jsx";

const Practice = lazy(() => import("./Practice.jsx"));
const Positions = lazy(() => import("../../components/Positions.jsx"));
/**
 * Interactive goal counter demonstrating how match results affect league points and goal difference.
 */
function ScoreExample() {
  const [home, setHome] = useState(2);
  const [away, setAway] = useState(1);
  const diff = home - away;
  return (
    <section className="card score-example">
      <small>Change either side to see how league points work.</small>
      <div className="my-4 grid grid-cols-2 divide-x divide-line">
        {[
          [home, setHome, "Home"],
          [away, setAway, "Away"],
        ].map(([goals, setGoals, label]) => (
          <div key={label} className="text-center font-semibold">
            {label}
            <div className="flex items-center justify-center gap-1 my-2">
              <Action
                className="circle disabled:opacity-30"
                aria-label={"Remove " + label + " goal"}
                disabled={!goals}
                onClick={() => setGoals(goals - 1)}
              >
                −
              </Action>
              <b className="text-2xl tabular-nums">{goals}</b>
              <Action
                className="circle disabled:opacity-30"
                aria-label={"Add " + label + " goal"}
                disabled={goals >= 9}
                onClick={() => setGoals(goals + 1)}
              >
                +
              </Action>
            </div>
          </div>
        ))}
      </div>
      <div key={home + "-" + away} className="score-outcome" aria-live="polite">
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

/**
 * Dispatches each Learn lesson ID to its interactive prose, diagram, or standings example.
 * @param props
 */
export function LessonBody({ lesson, data, league, setLeague }) {
  if (lesson.id === "match") return <MatchStory />;
  if (lesson.id === "positions")
    return (
      <Suspense fallback={<small>Loading pitch…</small>}>
        <Positions />
      </Suspense>
    );
  if (lesson.id === "play") return <Tactics />;
  if (lesson.id === "restarts") return <Restarts />;
  if (lesson.id === "table")
    return (
      <>
        <div className="lesson-worked">
          <h3>Worked example</h3>
          <p>
            Bayern win 2–1. Points: +3. Goal difference: 2 − 1 = +1. The win
            adds three points and increases GD by one.
          </p>
        </div>
        <ScoreExample />
        <p>
          In the five domestic leagues, clubs face each other home and away. The
          team with the most points wins. Tie-breakers vary by league.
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
        <PullQuote>
          3 points for a win — that’s why teams chase late goals instead of
          settling for a draw.
        </PullQuote>
        <InlineTerm term="goal difference">
          Goals scored minus goals conceded; splits teams level on points.
        </InlineTerm>
      </>
    );
  if (lesson.id === "finishes")
    return (
      <>
        <p>
          High finishes can earn a place in Europe. Relegation sends a club down
          a division. A play-off can decide who stays up. Cup results can change
          qualifying places.
        </p>
        <Dropdown
          label="League places"
          value={league}
          onChange={setLeague}
          options={leagueOptions.filter((option) =>
            domestic.includes(option.id),
          )}
        />
        <QualificationLegend key={league} table={data[league].table} places />
        <a href={competitionPath(league, current)}>
          See the full table <ArrowRight size={15} />
        </a>
        <p>
          <InlineTerm term="relegation">
            Dropping to the division below at the end of the season.
          </InlineTerm>
        </p>
      </>
    );
  if (lesson.id === "europe")
    return (
      <>
        <p>
          In the league phase, 36 clubs share one table. Each plays eight
          opponents in the Champions League and Europa League, or six in the
          Conference League.
        </p>
        <KnockoutGuide />
        <p>
          In a two-leg cup tie, add both scores from each club's perspective —
          win 2–0 and lose 1–0 and you advance 2–1 on{" "}
          <InlineTerm term="aggregate">
            The two leg scores added together.
          </InlineTerm>
          . Depending on the competition, a level tie can go to extra time (two
          15-minute halves) or a penalty shootout.
        </p>
        <a href={competitionPath(4, current, true)}>
          Explore the knockout bracket <ArrowRight size={15} />
        </a>
      </>
    );

  return (
    <Suspense fallback={null}>
      <Practice id={lesson.id} />
    </Suspense>
  );
}
