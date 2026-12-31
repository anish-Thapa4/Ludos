import { useState, useRef, useLayoutEffect } from "react";
import { Action, EmptyState } from "@anish-thapa4/forma";
import { Sheet } from "./Sheet.jsx";
import { Totals } from "./PlayerRow.jsx";
import { tr } from "../utils/i18n.js";

export function PlayerQuiz({ questions, restart, profile, close }) {
  const [answers, answer] = useState([]);
  const [index, next] = useState(0);
  const question = questions[index];
  const picked = answers[index];
  const hits = answers.filter((id, i) => questions[i].player.id === id).length;
  const done = answers.length === questions.length;
  const body = useRef(null);
  useLayoutEffect(() => {
    const target = body.current?.querySelector("button:enabled");
    target?.focus({ preventScroll: true });
    if (picked) target?.scrollIntoView({ block: "nearest" });
    else if (body.current) body.current.closest("dialog").scrollTop = 0;
  }, [picked, index]);
  return (
    <Sheet title="Guess the player" close={close}>
      {question ? (
        <section className="player-quiz" ref={body}>
          <small>{question.player.league} · ESPN</small>
          <div className="player-line" aria-live="polite">
            <strong>{question.player.team}</strong>
            <b>
              {index + 1}/{questions.length}
            </b>
          </div>
          <Totals ready list={[question.player]} />
          <div className="grid gap-2" key={index}>
            {question.choices.map((p) => (
              <Action
                className={
                  "pill" + (picked && p.id === question.player.id ? " on" : "")
                }
                key={p.id}
                disabled={!!picked}
                onClick={() => answer([...answers, p.id])}
              >
                {p.name}
                {picked && <> · {p.team}</>}
              </Action>
            ))}
          </div>
          {picked && (
            <>
              <div role="status">
                {tr(
                  picked === question.player.id ? "Correct!" : "Correct answer",
                )}{" "}
                · {question.player.name}
                <small>
                  {tr("Score")} · {hits}/{answers.length}
                </small>
              </div>
              <Action
                className="pill"
                onClick={() => {
                  if (done) {
                    restart();
                    next(0);
                    answer([]);
                  } else next(index + 1);
                }}
              >
                {tr(done ? "Play again" : "Next")}
              </Action>
              {done && (
                <div>
                  <h3>{tr("Review answers")}</h3>
                  {questions.map(({ player }, i) => (
                    <Action
                      className="choice"
                      key={player.id}
                      onClick={() => profile(player.id)}
                    >
                      <span>
                        {answers[i] === player.id ? "✓" : "×"} {player.name}
                        <small>{player.team}</small>
                      </span>
                    </Action>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <EmptyState title={tr("Not enough players for a quiz.")} />
      )}
    </Sheet>
  );
}
