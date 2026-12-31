// Keep reading progress and search when the lesson body changes.
import { tr } from "../utils/i18n.js";
import "virtual:forma-reader.css";
import { lazy, Suspense, useState } from "react";
import {
  EmptyState,
  Accordion,
  Action,
  Button,
  SearchField,
} from "@anish-thapa4/forma";
import {
  BookOpen as EmptyIcon,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import {
  LESSONS,
  questions,
  nextLesson,
  validLearn,
  searchLearn,
} from "../data/learn.mjs";
import { useStored } from "../utils/useStored.js";
import { trackEvent } from "../utils/appEvents.js";
import { scrollBehavior } from "../utils/motion.js";

import "./learn/reader.css";
import "./learn/exercises.css";
import "./learn/responsive.css";
import { KEY_POINTS, CHECKS } from "./learn/lessonContent.js";
const LessonReader = lazy(() =>
  import("./learn/LessonReader.jsx").then((m) => ({ default: m.LessonReader })),
);
import { lessonIds } from "../data/learnProgress.mjs";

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

/**
 * Learn page coordinating lesson progress, reading preferences, full-text handbook search, and comprehension checks.
 * Keeps lesson progress and search state intact when switching between lessons or opening reference FAQs.
 * @param props
 */
export function Learn({ data }) {
  const [league, setLeague] = useState(0);
  const [learn, setLearn] = useStored("learn", validLearn());
  const [query, setQuery] = useState("");
  const [view, setView] = useState(() =>
    lessonIds.includes(location.hash.slice(1)) ? location.hash.slice(1) : null,
  );
  const [correct, setCorrect] = useState({});
  const next = nextLesson(learn.done);
  const shown = view ?? next?.id ?? "match";

  /**
   * Persists a validated partial update to the user's Learn progress and font-size preferences.
   * @param patch
   */
  function update(patch) {
    const nextState = validLearn({ ...learn, ...patch });
    setLearn(nextState);
  }

  /**
   * Opens a lesson by ID, syncs the URL hash, and scrolls focus to its heading.
   * @param id
   */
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

  /**
   * Records a correct check answer and marks the lesson (and `learn_completed` analytics) complete when all pass.
   * @param id
   * @param index
   */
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

  const searching = query.trim().length >= 2;
  const results = searching
    ? searchLearn(
        query,
        entries.map((item) => ({
          ...item,
          text: item.text + " " + tr(item.title),
        })),
      )
    : [];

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
            ? (learn.done.length ? "Continue: " : "Start: ") + tr(next.title)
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
                    aria-label={tr(item.title)}
                    onClick={() => selectSearch(item)}
                  >
                    <span>
                      <b>{tr(item.title)}</b>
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
                <EmptyState
                  icon={<EmptyIcon size={24} />}
                  title={"No results for “" + query + "”"}
                >
                  Try “offside” or “GD”.
                </EmptyState>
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
                  <span className="t">{tr(l.title)}</span>
                </Action>
                <small className="learn-row-minutes" aria-hidden="true">
                  {l.minutes} min
                </small>
              </div>
            ))}
          </div>
        </div>
        <Suspense fallback={null}>
          <LessonReader
            {...{
              shown,
              learn,
              open,
              close,
              update,
              markCorrect,
              data,
              league,
              setLeague,
            }}
          />
        </Suspense>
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
