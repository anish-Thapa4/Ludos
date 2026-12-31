// Render one chapter and keep the toolbar, quiz and chapter navigation together.
import { tr } from "../../utils/i18n.js";
import { Badge, Button, ReadingToolbar } from "@anish-thapa4/forma";
import { LESSONS } from "../../data/learn.mjs";
import { CheckQuestion } from "../FootballGuide.jsx";
import { KEY_POINTS, CHECKS } from "./lessonContent.js";
import { LessonBody } from "./LessonBody.jsx";

/**
 * Renders a single Learn chapter with font-size controls, key points, interactive body, quiz, and next-lesson navigation.
 * @param props
 */
export function LessonReader({
  shown,
  learn,
  open,
  close,
  update,
  markCorrect,
  data,
  league,
  setLeague,
}) {
  const lesson = LESSONS.find((l) => l.id === shown) || LESSONS[0];
  const index = LESSONS.findIndex((item) => item.id === lesson.id);
  const related = {
    table: "reading-trends",
    finishes: "international",
    europe: "international",
    positions: "comparing-players",
    match: "predictions",
    "reading-trends": "table",
    international: "europe",
    "comparing-players": "positions",
    predictions: "reading-trends",
  };
  const extra = LESSONS.find((l) => l.id === related[shown]);
  const nextLessonData = LESSONS[index + 1];
  return (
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
            if (description && !description.startsWith(button.textContent))
              button.setAttribute(
                "aria-label",
                button.textContent + " " + description,
              );
          }
        }}
      >
        <h2>{tr(lesson.title)}</h2>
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
        <div key={lesson.id}>
          <LessonBody {...{ lesson, data, league, setLeague }} />
        </div>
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
        {extra && extra !== nextLessonData && (
          <Button onClick={() => open(extra.id)}>
            {tr("Related lesson")} · {tr(extra.title)}
          </Button>
        )}
        {nextLessonData ? (
          <Button variant="primary" onClick={() => open(nextLessonData.id)}>
            Next · {tr(nextLessonData.title)} →
          </Button>
        ) : (
          <Button variant="primary" onClick={close}>
            Back to all lessons
          </Button>
        )}
      </footer>
    </section>
  );
}
