import { useEffect, useState, useSyncExternalStore } from "react";
import { Action } from "@anish-thapa4/forma";
import {
  fixtureMeta,
  predictionLocked,
  predictionPoints,
} from "../utils/season/predictions.mjs";
import { read, save } from "../utils/storage.js";
import { tr } from "../utils/i18n.js";
import { trackEvent } from "../utils/appEvents.js";
import "../styles/predictions.css";

const empty = [];
const snapshot = () => read("predictions") ?? empty;
function subscribe(refresh) {
  window.addEventListener("storage", refresh);
  window.addEventListener("ludos-picks", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("ludos-picks", refresh);
  };
}
export const usePicks = () => useSyncExternalStore(subscribe, snapshot);

export default function ScorePick({ game, feed, expanded = false }) {
  const picks = usePicks();
  const item = fixtureMeta(feed, game);
  const pick = picks.find((p) => p.id === item?.id);
  const [editing, edit] = useState(false);
  const [draft, setDraft] = useState();
  const [, tick] = useState(0);
  const locked = predictionLocked(game);
  useEffect(() => {
    const delay = Date.parse(game.date) - Date.now();
    if (locked || delay > 2147483646) return;
    const timer = setTimeout(() => tick((n) => n + 1), Math.max(0, delay) + 1);
    return () => clearTimeout(timer);
  }, [game.date, locked]);
  if (!item) return null;
  const values = draft ?? [pick?.pickHome ?? 0, pick?.pickAway ?? 0];
  const points =
    pick &&
    predictionPoints({ home: pick.pickHome, away: pick.pickAway }, game);
  const saved = pick && (
    <small>
      {tr("Prediction")} {pick.pickHome}–{pick.pickAway}
      {points != null && " · " + points + " " + tr("pts")}
    </small>
  );
  if (locked) return saved;
  if (!editing && !(expanded && !pick))
    return (
      <div className="pick-summary">
        {saved}
        <Action
          className="pill"
          onClick={() => {
            setDraft(undefined);
            edit(true);
            trackEvent("prediction_started");
          }}
        >
          {tr(pick ? "Edit prediction" : "Predict")}
        </Action>
      </div>
    );
  function change(i, value) {
    const next = [...values];
    next[i] = value;
    setDraft(next);
  }
  function submit(e) {
    e.preventDefault();
    if (
      predictionLocked(game) ||
      !values.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)
    )
      return;
    const latest = snapshot();
    if (!latest.some((p) => p.id === item.id)) trackEvent("prediction_made");
    save("predictions", [
      ...latest.filter((p) => p.id !== item.id),
      { ...item, pickHome: values[0], pickAway: values[1] },
    ]);
    window.dispatchEvent(new Event("ludos-picks"));
    edit(false);
    setDraft(undefined);
  }
  return (
    <form className="prediction-form" onSubmit={submit}>
      {game.teams.map(({ name, id }, i) => (
        <div key={id}>
          <b>{name}</b>
          <div className="stepper">
            <button
              type="button"
              aria-label={tr("Subtract a goal") + " · " + name}
              disabled={values[i] <= 0}
              onClick={() => change(i, Number(values[i]) - 1)}
            >
              −
            </button>
            <input
              name={i ? "away" : "home"}
              type="number"
              min="0"
              max="20"
              required
              inputMode="numeric"
              aria-label={name + " · " + tr("Predicted goals")}
              value={values[i]}
              onChange={(e) =>
                change(i, e.target.value === "" ? "" : Number(e.target.value))
              }
            />
            <button
              type="button"
              aria-label={tr("Add a goal") + " · " + name}
              disabled={values[i] >= 20}
              onClick={() => change(i, Number(values[i]) + 1)}
            >
              +
            </button>
          </div>
        </div>
      ))}
      <section className="pick-controls">
        {editing && (
          <Action className="pill" onClick={() => edit(false)}>
            {tr("Cancel")}
          </Action>
        )}
        <button className="pill on" type="submit">
          {tr("Save")}
        </button>
      </section>
    </form>
  );
}
