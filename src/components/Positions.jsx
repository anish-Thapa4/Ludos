import { useState } from "react";
import { Action, Segments, InlineTerm } from "@anish-thapa4/forma";
import { scrollBehavior } from "../utils/motion.js";
const roles = {
  GK: [
    "Goalkeeper",
    "Start an attack with a short pass or find a teammate further upfield.",
    "Protect the goal. The keeper can usually handle the ball inside their own penalty area.",
  ],
  CB: [
    "Centre-back",
    "Pass through midfield or switch play to the other side.",
    "Mark the striker, challenge for crosses and cover a teammate who steps forward.",
  ],
  FB: [
    "Full-back",
    "Run outside the winger to give them a passing option or move inside to help midfield.",
    "Stop crosses and track runs down the flank.",
  ],
  WB: [
    "Wing-back",
    "Provide width, carry the ball forward and cross from near the goal line.",
    "Recover quickly to join the three centre-backs in a line of five.",
  ],
  DM: [
    "Holding midfielder",
    "Offer a safe pass in front of the defence and turn to move the ball forward.",
    "Block passes into the striker and cover gaps left by attacking teammates.",
  ],
  CM: [
    "Central midfielder",
    "Connect the defence and attack. A box-to-box midfielder also runs into the penalty area to finish moves.",
    "Close passing lanes and follow midfield runners back towards goal.",
  ],
  AM: [
    "Attacking midfielder",
    "Find pockets of space behind the opposing midfield and slip passes through to the forwards.",
    "Stop the opposition playing through the middle and support the first press.",
  ],
  WM: [
    "Wide midfielder",
    "Carry the ball up the wing and combine with the full-back.",
    "Drop alongside the central midfielders and help the full-back defend.",
  ],
  W: [
    "Winger",
    "Stretch the defence by staying wide. An inverted winger can cut inside onto their stronger foot to shoot.",
    "Press the opposing full-back and follow their forward runs.",
  ],
  ST: [
    "Striker",
    "Run behind the defence or hold the ball up until teammates arrive. A false nine drops into midfield to draw a defender out.",
    "Start the press by steering the player on the ball towards one side.",
  ],
};

const shapes = {
  "4–3–3": {
    lines: [
      ["FB", "CB", "CB", "FB"],
      ["CM", "DM", "CM"],
      ["W", "ST", "W"],
    ],
    tip: "Two wingers stretch the back line. The holding midfielder stays deeper so the other two can join attacks.",
  },
  "4–4–2": {
    lines: [
      ["FB", "CB", "CB", "FB"],
      ["WM", "CM", "CM", "WM"],
      ["ST", "ST"],
    ],
    tip: "Two strikers can combine near goal. The wide midfielders tuck in when the other team has an extra player in the middle.",
  },
  "3–5–2": {
    lines: [
      ["CB", "CB", "CB"],
      ["WB", "CM", "DM", "CM", "WB"],
      ["ST", "ST"],
    ],
    tip: "Wing-backs supply the width. When they retreat, the three defenders become a back five.",
  },
  "4–2–3–1": {
    lines: [["FB", "CB", "CB", "FB"], ["DM", "DM"], ["W", "AM", "W"], ["ST"]],
    tip: "Two holding midfielders protect the defence. The attacking midfielder links them to the lone striker.",
  },
};

function observePitch(node) {
  const observer = new IntersectionObserver(([entry]) => {
    node.toggleAttribute("data-in-view", entry.isIntersecting);
  });
  observer.observe(node);
  return () => observer.disconnect();
}

/**
 * Interactive pitch diagram letting learners switch formations and tap positions to inspect attacking and defensive roles.
 */
export default function Positions() {
  const [shape, setShape] = useState("4–3–3");
  const [selected, select] = useState(9);
  const { lines, tip } = shapes[shape];
  const players = [["GK"], ...lines].flatMap((line, row) =>
    line.map((role, i) => ({
      role,
      x: 50 + (i - (line.length - 1) / 2) * Math.min(90 / line.length, 29),
      y:
        90 -
        (row * 79) / lines.length +
        (role === "DM" && line.length > 2 ? 6 : 0),
    })),
  );
  const { role } = players[selected];
  const [name, attack, defend] = roles[role];
  return (
    <>
      <p>
        Read the numbers from defence to attack. A 4–3–3 has four defenders,
        three midfielders and three forwards. The goalkeeper makes eleven.
        Choose a formation and tap any player to see their role.{" "}
        <InlineTerm term="formation">
          How the ten outfield players line up, read defence to attack.
        </InlineTerm>
      </p>
      <div className="lesson-see">
        <Segments
          label="Formation"
          values={Object.keys(shapes)}
          value={shape}
          onChange={setShape}
        />
        <div className="formation">
          <div
            ref={observePitch}
            className="pitch"
            role="group"
            aria-label="Starting eleven"
          >
            <svg
              viewBox="0 0 300 360"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M8 8H292V352H8ZM8 180H292M68 8V70H232V8M111 8V32H189V8M68 352V290H232V352M111 352V328H189V352M120 70Q150 96 180 70M120 290Q150 264 180 290" />
              <circle cx="150" cy="180" r="38" />
              <circle cx="150" cy="180" r="2" />
            </svg>
            {players.map(({ role, x, y }, i) => (
              <Action
                key={i}
                style={{ left: x + "%", top: y + "%" }}
                aria-label={roles[role][0] + ", player " + (i + 1)}
                aria-pressed={selected === i}
                onClick={(event) => {
                  select(i);
                  const formation = event.currentTarget.closest(".formation");
                  if (
                    formation.getBoundingClientRect().bottom > innerHeight &&
                    matchMedia("(max-width: 600px)").matches
                  )
                    formation.scrollIntoView({
                      block: "start",
                      behavior: scrollBehavior(),
                    });
                }}
              >
                {role}
              </Action>
            ))}
          </div>
          <div className="role-copy" aria-live="polite">
            <h3>{name}</h3>
            <b>With the ball</b>
            <p>{attack}</p>
            <b>Without the ball</b>
            <p>{defend}</p>
          </div>
        </div>
      </div>
      <p>
        <b>{shape}</b> · {tip}
      </p>
    </>
  );
}
