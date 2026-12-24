import { tr } from "../utils/i18n.js";
import "virtual:forma-reader.css";
import { lazy, Suspense, useState } from "react";
import {
  Accordion,
  Action,
  Badge,
  Button,
  InlineTerm,
  PullQuote,
  ReadingToolbar,
  SearchField,
} from "@anish-thapa4/forma";
import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import { domestic, leagueOptions } from "../data/competitions.mjs";
import {
  LESSONS,
  nextLesson,
  validLearn,
  searchLearn,
} from "../data/learn.mjs";
import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/analytics.mjs";
import { scrollBehavior } from "../utils/motion.js";
import { statLabels, statDefinitions } from "../utils/football.js";
import { competitionPath } from "../data/routes.mjs";
import { current } from "../data/season.js";
import { questions } from "../data/content.mjs";
import { Dropdown } from "../components/Dropdown.jsx";
import { QualificationLegend } from "../components/QualificationLegend.jsx";
import { KnockoutGuide } from "../components/KnockoutGuide.jsx";
import {
  MatchStory,
  Tactics,
  Restarts,
  CheckQuestion,
} from "./FootballGuide.jsx";
import "./learn/reader.css";
import "./learn/exercises.css";
import "./learn/responsive.css";

const Positions = lazy(() => import("../components/Positions.jsx"));
const KEY_POINTS = {
  match: [
    "Two teams of eleven, two 45-minute halves.",
    "The referee adds time for delays at the end of each half.",
    "The team with more goals wins. A level score means a draw.",
  ],
  positions: [
    "Formations read defence → midfield → attack; the keeper makes eleven.",
    "Every role has a job with the ball and without it.",
    "Tap any player on the pitch to see both jobs.",
  ],
  play: [
    "Watch the space, not just the ball.",
    "An overlap forces one defender to choose who to follow.",
    "Losing the ball high up the pitch invites the counter-attack.",
  ],
  restarts: [
    "Which line, who touched it last — that decides the restart.",
    "Offside is judged when the ball is played, not when it arrives.",
    "Level is onside. Being in an offside position is not yet an offence.",
  ],
  table: [
    "Win = 3 points, draw = 1, loss = 0.",
    "Goal difference (GD) splits teams level on points.",
    "Form reads left to right — latest result on the right.",
  ],
  finishes: [
    "Top finishes earn European places; bottom places drop a division.",
    "A play-off can decide who goes up or stays up.",
    "Cup winners can take a European place from the league.",
  ],
  europe: [
    "36 clubs, one league-phase table, then knockouts.",
    "Top 8 go straight through; 9th–24th play off for the rest.",
    "Two-leg ties are decided on aggregate — add both scores.",
  ],
};

const CHECKS = {
  match: [
    {
      question: "A goal is scored at 90+3′. What does the +3 mean?",
      choices: [
        "Three goals were disallowed",
        "Three minutes of added time",
        "The scorer's shirt number",
      ],
      answer: 1,
      explanation:
        "The referee adds time for delays; 90+3′ is three minutes into it.",
    },
    {
      question: "It finishes 1–1 in a league match. What happens?",
      choices: ["Extra time", "Penalties", "A draw — a point each"],
      answer: 2,
      explanation:
        "League matches can end level; cup ties are the ones that may need more.",
    },
  ],
  positions: [
    {
      question: "In a 4–2–3–1, how many players start in defence?",
      choices: ["Two", "Three", "Four"],
      answer: 2,
      explanation:
        "Read left to right: 4 defenders, 2 holding midfielders, 3 attackers behind 1 striker.",
    },
    {
      question:
        "Your team has the ball. What is the holding midfielder's main job?",
      choices: [
        "Offer a safe pass and shield the defence",
        "Stay on the last defender",
        "Take every corner",
      ],
      answer: 0,
      explanation:
        "They link defence to attack and cover the space in front of the centre-backs.",
    },
  ],
  play: [
    {
      question: "Who can cover the space behind an attacking full-back?",
      choices: ["The opposition winger", "The holding midfielder"],
      answer: 1,
      explanation: "The midfielder slides across to slow the counter-attack.",
    },
    {
      question:
        "A winger cuts inside and the full-back runs past on the outside. That run is…",
      choices: ["An overlap", "A press", "Offside"],
      answer: 0,
      explanation: "Outside = overlap; the inside version is an underlap.",
    },
  ],
  restarts: [
    {
      question: "A keeper tips a shot over the bar. What comes next?",
      choices: ["Goal kick", "Throw-in", "Corner"],
      answer: 2,
      explanation: "The keeper was the last defender to touch it.",
    },
    {
      question:
        "An attacker is level with the second-last opponent when the pass is played. Offside?",
      choices: ["Yes", "No — level is onside"],
      answer: 1,
      explanation:
        "Level is onside, and the moment that counts is when the ball is played.",
    },
  ],
  table: [
    {
      question: "Your club wins 2–0. How do points and GD change?",
      choices: [
        "+3 points, GD +2",
        "+2 points, GD +2",
        "+3 points, GD unchanged",
      ],
      answer: 0,
      explanation: "A win is always 3 points; GD moves by the margin, here +2.",
    },
    {
      question:
        "Two clubs are level on points. What usually splits them first?",
      choices: [
        "Goals scored in away games",
        "Goal difference",
        "Alphabetical order",
      ],
      answer: 1,
      explanation:
        "GD first in most leagues; exact tie-breakers vary by league.",
    },
  ],
  finishes: [
    {
      question: "A club finishes in the relegation places. Next season it…",
      choices: ["Plays in Europe", "Drops a division", "Starts on −10 points"],
      answer: 1,
      explanation: "Relegation sends a club down; promotion brings another up.",
    },
    {
      question:
        "Can a cup result change who qualifies for Europe from the league?",
      choices: ["Yes — cup winners can take a place", "No, never"],
      answer: 0,
      explanation:
        "That's why qualification places can shift late in the season.",
    },
  ],
  europe: [
    {
      question:
        "In the Champions League league phase, how many opponents does each club play?",
      choices: ["Six", "Eight", "Thirty-five"],
      answer: 1,
      explanation:
        "Eight opponents in one 36-club table (six in the Conference League).",
    },
    {
      question: "You win the first leg 2–0 and lose the second 1–0. Aggregate?",
      choices: ["2–1 — you advance", "2–2 — extra time", "1–1 — penalties"],
      answer: 0,
      explanation:
        "Add both scores from your club's perspective: 2 scored, 1 conceded.",
    },
  ],
};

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

export function Learn({ data }) {
  const [league, setLeague] = useState(0);
  const [learn, setLearn] = useState(() => validLearn(read("learn")));
  const [query, setQuery] = useState("");
  const [view, setView] = useState(() =>
    /^#(match|positions|play|restarts|table|finishes|europe)$/.test(
      location.hash,
    )
      ? location.hash.slice(1)
      : null,
  );
  const [correct, setCorrect] = useState({});
  const next = nextLesson(learn.done);
  const shown = view ?? next?.id ?? "match";

  function update(patch) {
    const nextState = validLearn({ ...learn, ...patch });
    setLearn(nextState);
    save("learn", nextState);
  }

  function open(id) {
    setQuery("");
    setView(id);
    const url = new URL(location.href);
    url.hash = id;
    history.replaceState(history.state, "", url);
    requestAnimationFrame(() => {
      const card = document.querySelector(".learn-lesson");
      card?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
      card?.querySelector(".lesson-heading")?.focus({ preventScroll: true });
    });
  }

  function close() {
    setView(null);
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
    requestAnimationFrame(() =>
      document
        .querySelector(".learn")
        ?.scrollIntoView({ block: "start", behavior: scrollBehavior() }),
    );
  }

  function markCorrect(id, index) {
    const ids = new Set(correct[id]);
    ids.add(index);
    setCorrect({ ...correct, [id]: ids });
    if (ids.size === CHECKS[id].length && !learn.done.includes(id)) {
      setView(id);
      const done = [...learn.done, id];
      update({ done });
      if (done.length === LESSONS.length) trackEvent("learn_completed");
    }
  }

  const entries = [
    ...LESSONS.map((l) => ({
      kind: "lesson",
      id: l.id,
      title: l.title,
      text: [l.outcome, ...l.words, ...KEY_POINTS[l.id]].join(" "),
    })),
    ...LESSONS.flatMap((l) =>
      l.words.map((word) => ({
        kind: "word",
        id: l.id,
        title: word,
        text: "",
      })),
    ),
    ...questions.map(([title, answer]) => ({
      kind: "faq",
      id: "reference",
      title,
      text: answer,
    })),
  ];
  const searching = query.trim().length >= 2;
  const results = searching ? searchLearn(query, entries) : [];

  function selectSearch(item) {
    if (item.kind === "faq") {
      setQuery("");
      close();
      requestAnimationFrame(() =>
        document
          .getElementById("learn-reference")
          ?.scrollIntoView({ block: "start", behavior: scrollBehavior() }),
      );
    } else open(item.id);
  }

  const lesson = LESSONS.find((l) => l.id === shown) || LESSONS[0];
  const index = LESSONS.findIndex((item) => item.id === lesson.id);
  const nextLessonData = LESSONS[index + 1];

  let body;
  if (lesson.id === "match") body = <MatchStory />;
  if (lesson.id === "positions")
    body = (
      <Suspense fallback={<small>Loading pitch…</small>}>
        <Positions />
      </Suspense>
    );
  if (lesson.id === "play") body = <Tactics />;
  if (lesson.id === "restarts") body = <Restarts />;
  if (lesson.id === "table")
    body = (
      <>
        <div className="lesson-worked">
          <h3>Worked example</h3>
          <p>
            Bayern win 2–1. Points: +3. Goal difference: 2 − 1 = +1. So one
            result moves two numbers — points first, GD as the tie-breaker.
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
    body = (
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
    body = (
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
    <article className={"learn" + (view ? " is-lesson" : "")}>
      <header className="learn-hero card">
        <div className="flex items-center gap-3">
          <span className="circle on">
            <BookOpen size={20} />
          </span>
          <div>
            <h1>{tr("Football basics")}</h1>
            <small>
              {learn.done.length} of {LESSONS.length} complete ·{" "}
              {LESSONS.reduce((n, l) => n + l.minutes, 0)} min total
            </small>
          </div>
        </div>
        <Button variant="primary" onClick={() => open(next?.id || "match")}>
          {next
            ? (learn.done.length ? "Continue: " : "Start: ") + next.title
            : "Review lessons"}{" "}
          <ArrowRight size={16} />
        </Button>
      </header>
      <div className="learn-layout">
        <div className="learn-rail">
          <SearchField
            label="Search Learn"
            placeholder={tr("Search lessons and terms")}
            value={query}
            onChange={setQuery}
          />
          {searching && (
            <div className="learn-path card">
              {results.length ? (
                results.map((item) => (
                  <Action
                    key={item.kind + "-" + item.id + "-" + item.title}
                    className="learn-row"
                    aria-label={item.title}
                    onClick={() => selectSearch(item)}
                  >
                    <span>
                      <b>{item.title}</b>
                      <small>
                        {item.kind === "lesson"
                          ? "Lesson"
                          : item.kind === "word"
                            ? "Word"
                            : "Question"}
                      </small>
                    </span>
                  </Action>
                ))
              ) : (
                <p className="p-4">
                  No results for “{query}”. Try “offside” or “GD”.
                </p>
              )}
            </div>
          )}
          <div
            hidden={searching}
            role="navigation"
            className="learn-path card"
            aria-label={tr("Lessons")}
          >
            {LESSONS.map((l, i) => (
              <div className="learn-row-wrap" key={l.id}>
                <Action
                  className={
                    learn.done.includes(l.id)
                      ? "learn-row is-done"
                      : "learn-row"
                  }
                  aria-description={
                    learn.done.includes(l.id) ? "Complete" : l.outcome
                  }
                  aria-current={shown === l.id ? "location" : undefined}
                  onClick={() => open(l.id)}
                >
                  <span
                    className="n"
                    aria-hidden="true"
                    data-step={learn.done.includes(l.id) ? "✓" : i + 1}
                  />
                  <span className="t">{l.title}</span>
                </Action>
                <small className="learn-row-minutes" aria-hidden="true">
                  {l.minutes} min
                </small>
              </div>
            ))}
          </div>
        </div>
        {shown && (
          <section className="learn-lesson card">
            <div className="lesson-head">
              <span className="kicker">
                Lesson {index + 1} of {LESSONS.length} · {lesson.minutes} min
              </span>
              <Button className="lesson-back" onClick={close}>
                <span aria-hidden="true">←</span> {tr("All lessons")}
              </Button>
              <ReadingToolbar
                size={learn.size}
                onChange={(size) => update({ size })}
              />
            </div>
            <div
              className="lesson-heading"
              tabIndex={-1}
              ref={(node) => {
                if (!node) return;
                for (const button of node.parentElement.querySelectorAll(
                  ".forma-reading-tools button",
                )) {
                  const description = button.getAttribute("aria-label");
                  if (
                    description &&
                    !description.startsWith(button.textContent)
                  )
                    button.setAttribute(
                      "aria-label",
                      button.textContent + " " + description,
                    );
                }
              }}
            >
              <h2>{lesson.title}</h2>
            </div>
            <section className="lesson" style={{ fontSize: learn.size }}>
              <div className="lesson-key">
                <h3>Key points</h3>
                <ul>
                  {KEY_POINTS[lesson.id].map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
              <div key={lesson.id}>{body}</div>
              <div className="lesson-check">
                <h3>Check yourself</h3>
                <small role="status">
                  {learn.done.includes(lesson.id)
                    ? "Lesson complete"
                    : "Answer both questions correctly to complete this lesson."}
                </small>
                {CHECKS[lesson.id].map((check, i) => (
                  <CheckQuestion
                    key={check.question}
                    {...check}
                    onCorrect={() => markCorrect(lesson.id, i)}
                  />
                ))}
              </div>
              <p className="lesson-words">
                <span>Key terms</span>
                {lesson.words.map((word) => (
                  <Badge key={word}>{word}</Badge>
                ))}
              </p>
            </section>
            <footer className="lesson-nav">
              {nextLessonData ? (
                <Button
                  variant="primary"
                  onClick={() => open(nextLessonData.id)}
                >
                  Next · {nextLessonData.title} →
                </Button>
              ) : (
                <Button variant="primary" onClick={close}>
                  Back to all lessons
                </Button>
              )}
            </footer>
          </section>
        )}
      </div>
      <section className="learn-reference card" id="learn-reference">
        <h2>{tr("Quick answers")}</h2>
        <Accordion
          items={questions.map(([title, answer]) => ({
            title,
            content: <p>{answer}</p>,
          }))}
        />
        <a
          className="laws-link"
          target="_blank"
          rel="noopener noreferrer"
          href="https://www.theifab.com/laws/latest/"
        >
          Explore the official Laws of the Game <ArrowUpRight size={16} />
        </a>
      </section>
    </article>
  );
}
