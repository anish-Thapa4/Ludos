import { useId, useState } from "react";
import {
  Radio,
  InlineTerm,
  Slider,
  TimelineScrubber,
} from "@anish-thapa4/forma";
import { offsideVerdict } from "../data/learn.mjs";

const moments = [
  {
    label: "Kick-off",
    content:
      "A player starts play from the centre spot. Watch how the team spreads out to give the player on the ball a choice of passes.",
  },
  {
    label: "23′ · Goal",
    content:
      "The right winger beats a defender and crosses for the striker to score. The other team restarts at the centre spot, trailing 1–0.",
  },
  {
    label: "Half-time",
    content:
      "After 45 minutes and added time, play pauses. The teams switch ends and the side that didn’t kick off first starts the second half.",
  },
  {
    label: "72′ · Substitution",
    content:
      "The trailing coach swaps a defender for a forward. Look for an extra player in the penalty area and more space behind the defence.",
  },
  {
    label: "90+3′ · Equaliser",
    content:
      "The substitute scores in added time. The clock keeps running during most delays, so the referee adds time at the end of each half.",
  },
  {
    label: "Full-time",
    content:
      "The referee ends the match at 1–1. In a league, each team earns a point. A cup tie may still need extra time or a penalty shootout.",
  },
];

/**
 * Interactive timeline scrubbing through key moments of a 90-minute match for the Learn reader.
 */
export function MatchStory() {
  const [moment, setMoment] = useState(0);
  return (
    <>
      <p>
        Move the match clock from kick-off to the final whistle to see how the
        game unfolds.
      </p>
      <div className="lesson-see">
        <div className="story">
          <TimelineScrubber
            label="Match clock"
            events={moments}
            value={moment}
            onChange={setMoment}
          />
        </div>
      </div>
      <p>
        When your team has{" "}
        <InlineTerm term="possession">
          A team has possession while it controls the ball.
        </InlineTerm>
        , watch who moves into space to receive a pass. As soon as the ball
        changes hands, look for the first player to run back.{" "}
        <InlineTerm term="added time">
          Minutes the referee adds for delays; the clock itself never stops.
        </InlineTerm>
      </p>
    </>
  );
}

/**
 * Short Learn guide introducing overlaps, counter-attacks, and pressing with inline definitions.
 */
export function Tactics() {
  return (
    <>
      <p>
        Follow a full-back as a winger receives the ball. If the full-back
        sprints past on the outside, that’s an{" "}
        <InlineTerm term="overlap">
          A run beyond a teammate on the outside. A run on the inside is an
          underlap.
        </InlineTerm>
        . The defender now has to choose who to follow.
      </p>
      <h3>When the ball changes hands</h3>
      <p>
        If the winger loses the ball, the full-back is still high up the pitch.
        A quick{" "}
        <InlineTerm term="counter-attack">
          An attack launched just after regaining possession, before the other
          side can get organised.
        </InlineTerm>{" "}
        into the empty space can lead to a shot in just a few passes.
      </p>
      <h3>Press or retreat?</h3>
      <p>
        Nearby players can try to win the ball back immediately with a{" "}
        <InlineTerm term="press">
          Several players close down the ball carrier and block nearby passes
          together.
        </InlineTerm>
        . If the opponent slips through, watch the defenders drop towards their
        own goal to buy time.
      </p>
    </>
  );
}

/**
 * Interactive offside position visualizer allowing learners to drag an attacker across the defensive line.
 */
export function OffsideSlider() {
  const [attacker, setAttacker] = useState(14);
  const secondLast = 10;
  const ball = 22;
  const verdict = offsideVerdict(attacker, secondLast, ball);
  return (
    <div className="story offside">
      <p>
        The ball is played from 22 metres out. The second-last opponent stands
        10 metres from goal. Move the attacker:
      </p>
      <Slider
        label="Attacker, metres from goal"
        min={2}
        max={30}
        value={attacker}
        format={(v) => v + " m"}
        onChange={setAttacker}
      />
      <div className="offside-track" aria-hidden="true">
        <span
          className="offside-line"
          style={{ left: (secondLast / 30) * 100 + "%" }}
        />
        <span
          className="offside-ball"
          style={{ left: (ball / 30) * 100 + "%" }}
        />
        <span
          className={"offside-player" + (verdict.offside ? " is-offside" : "")}
          style={{ left: (attacker / 30) * 100 + "%" }}
        />
      </div>
      <div className="offside-ends" aria-hidden="true">
        <span>Goal line</span>
        <span>Halfway</span>
      </div>
      <p aria-live="polite">
        <b>{verdict.offside ? "Offside position." : "Onside."}</b>{" "}
        {verdict.text}
      </p>
      <small>
        Position alone is not an offence — the attacker must also get involved,
        for example by receiving the pass.
      </small>
    </div>
  );
}

/**
 * Learn lesson explaining restarts, fouls, cards, and offside with the interactive offside diagram.
 */
export function Restarts() {
  return (
    <>
      <p>
        The whole ball has to cross the line to go out. Look at which line it
        crossed and who touched it last.
      </p>
      <h3>Over the touchline</h3>
      <p>
        The other team takes a throw-in with both hands from behind and over the
        head. Part of each foot must be on the line or on the ground outside it.
      </p>
      <h3>Over the goal line</h3>
      <p>
        If no goal was scored, a final touch by the attackers means a goal kick
        for the defenders. If a defender touched it last, the attackers get a
        corner.
      </p>
      <h3>After a foul</h3>
      <p>
        Watch the referee’s arm. A raised arm signals an{" "}
        <InlineTerm term="indirect free kick">
          Another player must touch the ball before a goal can be scored.
        </InlineTerm>
        . A direct free kick can go straight into the opponent’s goal.
      </p>
      <h3>Offside</h3>
      <OffsideSlider />
      <p>
        Freeze the action when a teammate plays the ball. An attacker in the
        opposing half is in an offside position if nearer the goal line than
        both the ball and the second-last opponent. Level is fine. The referee
        penalises involvement in play, such as receiving the pass or blocking
        the keeper's view. You can't be offside directly from a throw-in, goal
        kick or corner.
      </p>
      <h3>Fouls & cards</h3>
      <p>
        A trip usually earns a direct free kick, which can go straight into
        goal. Inside their own penalty area, that offence means a penalty from
        11 metres. Yellow is a caution; a second yellow or a straight red sends
        a player off, and their team plays short.
      </p>
    </>
  );
}

/**
 * Multiple-choice comprehension check used inside Learn lessons, calling `onCorrect` on the right choice.
 * @param props
 */
export function CheckQuestion({
  question,
  choices,
  answer,
  explanation,
  onCorrect,
}) {
  const [pick, setPick] = useState(null);
  const name = useId();
  const correct = pick === answer;
  return (
    <fieldset className="forma-quiz">
      <legend>{question}</legend>
      {choices.map((item, i) => (
        <label key={item}>
          <Radio
            name={name}
            checked={pick === i}
            onChange={() => {
              setPick(i);
              if (i === answer) onCorrect?.();
            }}
          />
          {item}
        </label>
      ))}
      <div role="status">
        {pick !== null &&
          (correct ? (
            <>Correct. {explanation}</>
          ) : (
            <>Not quite. {explanation}</>
          ))}
      </div>
    </fieldset>
  );
}
