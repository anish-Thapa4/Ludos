import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClubCrest } from "./ClubCrest.jsx";
import { Sheet } from "./Sheet.jsx";
import { date } from "../utils/football.js";
import { Action } from "@anish-thapa4/forma";
import {
  fixtureMeta,
  predictionLocked,
  predictionPoints,
} from "../utils/season/predictions.mjs";
import { useStored } from "../utils/useStored.js";
import { tr } from "../utils/i18n.js";
import { trackEvent } from "../utils/appEvents.js";
import "../styles/predictions.css";

export const usePicks = () => useStored("predictions", [])[0];

export default function ScorePick({
  game,
  feed,
  expanded = false,
  showTeams = false,
  allowRemove = false,
}) {
  const [picks, savePicks] = useStored("predictions", []);
  const item = fixtureMeta(feed, game);
  const pick = picks.find((p) => p.id === item?.id);
  const [editing, edit] = useState(false);
  const [confirming, confirm] = useState(false);
  const [draft, setDraft] = useState();
  const [rating, setRating] = useState();
  const confidence = rating ?? pick?.confidence ?? 0;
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
  const open = () => {
    setDraft(undefined);
    setRating(undefined);
    confirm(false);
    edit(true);
    trackEvent("prediction_started");
  };
  const close = () => edit(false);
  const trigger = (
    <Action
      className={expanded ? "pill" : "pill predict-action"}
      onClick={open}
      aria-haspopup={expanded ? undefined : "dialog"}
      aria-label={
        pick
          ? tr("Edit prediction") + " " + pick.pickHome + "–" + pick.pickAway
          : tr("Predict")
      }
    >
      {pick
        ? pick.pickHome + "–" + pick.pickAway + " · " + tr("Edit")
        : tr("Predict")}
    </Action>
  );
  if (!expanded && !editing) return trigger;
  if (expanded && pick && !editing)
    return (
      <div className="pick-summary">
        {showTeams && <b>{game.teams.map((t) => t.name).join(" · ")}</b>}
        {trigger}
      </div>
    );
  function change(i, value) {
    const next = [...values];
    next[i] = value;
    setDraft(next);
  }
  function update(remove) {
    if (predictionLocked(game)) return;
    savePicks((latest) => {
      const next = latest.filter((p) => p.id !== item.id);
      if (!remove) {
        if (latest.length === next.length) trackEvent("prediction_made");
        next.push({
          ...item,
          pickHome: values[0],
          pickAway: values[1],
          ...(confidence && { confidence }),
        });
      }
      return next;
    });
    edit(false);
    setDraft(undefined);
    setRating(undefined);
  }
  function submit(e) {
    e.preventDefault();
    if (values.every((n) => Number.isInteger(n) && n >= 0 && n <= 20))
      update(false);
  }
  if (allowRemove && confirming)
    return (
      <section className="pick-controls">
        <b className="w-full text-center">{tr("Remove prediction?")}</b>
        <Action className="pill" onClick={() => confirm(false)}>
          {tr("Cancel")}
        </Action>
        <Action className="pill on" onClick={() => update(true)}>
          {tr("Remove")}
        </Action>
      </section>
    );
  const form = (
    <form className="prediction-form" onSubmit={submit}>
      {game.teams.map((team, i) => (
        <div key={team.id}>
          <b>
            <ClubCrest team={team} size={23} />
            {team.name}
          </b>
          <div className="stepper">
            <Action
              type="button"
              aria-label={tr("Subtract a goal") + " · " + team.name}
              disabled={values[i] <= 0}
              onClick={() => change(i, Number(values[i]) - 1)}
            >
              −
            </Action>
            <input
              name={i ? "away" : "home"}
              type="number"
              min="0"
              max="20"
              required
              inputMode="numeric"
              aria-label={team.name + " · " + tr("Predicted goals")}
              value={values[i]}
              onChange={(e) =>
                change(i, e.target.value === "" ? "" : Number(e.target.value))
              }
            />
            <Action
              type="button"
              aria-label={tr("Add a goal") + " · " + team.name}
              disabled={values[i] >= 20}
              onClick={() => change(i, Number(values[i]) + 1)}
            >
              +
            </Action>
          </div>
        </div>
      ))}
      <fieldset className="pick-confidence">
        <legend>
          {tr("Confidence")} · {tr("Optional")}
        </legend>
        {["Low", "Medium", "High"].map((level, i) => (
          <Action
            key={level}
            type="button"
            className={"pill" + (confidence === i + 1 ? " on" : "")}
            aria-pressed={confidence === i + 1}
            onClick={() => setRating(confidence === i + 1 ? 0 : i + 1)}
          >
            {tr(level)}
          </Action>
        ))}
      </fieldset>
      <section className="pick-controls">
        {editing && (
          <Action type="button" className="pill" onClick={close}>
            {tr("Cancel")}
          </Action>
        )}
        <Action className="pill on" type="submit">
          {tr("Save")}
        </Action>
      </section>
      {allowRemove && pick && (
        <Action
          type="button"
          className="pick-remove"
          onClick={() => confirm(true)}
        >
          {tr("Remove prediction")}
        </Action>
      )}
    </form>
  );
  if (expanded) return form;
  return (
    <>
      {trigger}
      {createPortal(
        <Sheet
          title={pick ? "Edit prediction" : "Your prediction"}
          close={close}
        >
          <div className="pick-sheet">
            <small>
              {game.competition} · {date(game.date)}
            </small>
            {form}
            <small>{tr("Picks lock at kickoff.")}</small>
          </div>
        </Sheet>,
        document.body,
      )}
    </>
  );
}
