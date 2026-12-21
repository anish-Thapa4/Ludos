import { scrollBehavior } from "../utils/motion.js";
import { useState } from "react";
import {
  Action,
  ArticleHeader,
  ChapterPager,
  InlineTerm,
  Quiz,
  ReadingToolbar,
  Segments,
  TableOfContents,
  TimelineScrubber,
} from "@anish-thapa4/forma";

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

function MatchStory() {
  const [moment, setMoment] = useState(0);
  return (
    <>
      <p>
        Two teams of eleven play two 45-minute halves. A goal counts when the
        whole ball crosses the goal line between the posts and under the bar
        without an offence. The team with more goals wins. Follow a sample game
        from the first pass to the final whistle. Move the slider to see what
        changes.
      </p>
      <div className="story">
        <TimelineScrubber
          label="Match clock"
          events={moments}
          value={moment}
          onChange={setMoment}
        />
      </div>
      <p>
        When your team has{" "}
        <InlineTerm term="possession">
          A team has possession while it controls the ball.
        </InlineTerm>
        , watch who moves into space to receive a pass. As soon as the ball
        changes hands, look for the first player to run back.
      </p>
    </>
  );
}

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

// Rows run from our goal towards the opposition. Each row is spaced across the pitch.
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

// Keep the floating shortcut clear of the interactive board on phones.
function observePitch(node) {
  const observer = new IntersectionObserver(([entry]) => {
    node.toggleAttribute("data-in-view", entry.isIntersecting);
  });
  observer.observe(node);
  return () => observer.disconnect();
}

function Positions() {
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
        Choose a formation and tap any player to see their role.
      </p>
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
      <p>
        <b>{shape}</b> · {tip}
      </p>
    </>
  );
}

function Tactics() {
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
      <Quiz
        question="Who can cover the space behind the attacking full-back?"
        choices={["The opposition winger", "The holding midfielder"]}
        answer={1}
        explanation="The midfielder can slide across to slow down the counter-attack."
      />
    </>
  );
}

function Restarts() {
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
      <Quiz
        question="A keeper tips a shot over the bar. What comes next?"
        choices={["Goal kick", "Throw-in", "Corner"]}
        answer={2}
        explanation="The keeper was the last defender to touch the ball."
      />
    </>
  );
}

const lessons = {
  "How a match works": MatchStory,
  "Positions & formations": Positions,
  "Reading the play": Tactics,
  "Restarts & fouls": Restarts,
};
const chapters = Object.keys(lessons);
export function FootballGuide({ guide }) {
  return (
    <GuideReader label="Football handout" chapters={chapters} guide={guide}>
      {(chapter) => {
        const Lesson = lessons[chapter];
        return <Lesson />;
      }}
    </GuideReader>
  );
}

export function GuideReader({ label, chapters, guide, children }) {
  const [chapter, turn] = useState(chapters[0]);
  function goTo(next) {
    turn(next);
    requestAnimationFrame(() => jumpToGuide(guide));
  }
  const [size, resize] = useState(16);

  return (
    <section
      className="card guide"
      ref={guide}
      tabIndex={-1}
      aria-label={label}
    >
      <div className="reader">
        <TableOfContents
          label={label}
          items={chapters}
          value={chapter}
          onChange={goTo}
        />
        <article
          ref={(node) => {
            if (!node) return;
            // Forma's toolbar exposes only a description. Include each visible glyph.
            for (const button of node.querySelectorAll(
              ".forma-reading-tools button",
            )) {
              const description = button.getAttribute("aria-label");
              if (!description.startsWith(button.textContent))
                button.setAttribute(
                  "aria-label",
                  button.textContent + " " + description,
                );
            }
            node
              .querySelector(".forma-pager")
              ?.setAttribute("aria-label", label + " chapters");
          }}
        >
          <div className="guide-controls">
            <small>
              Chapter {chapters.indexOf(chapter) + 1} of {chapters.length}
            </small>
            <ReadingToolbar size={size} onChange={resize} />
          </div>
          <div key={chapter} className="lesson" style={{ fontSize: size }}>
            <ArticleHeader title={chapter} />
            {children(chapter)}
          </div>
          <ChapterPager chapters={chapters} value={chapter} onChange={goTo} />
        </article>
      </div>
    </section>
  );
}

export function jumpToGuide(guide) {
  guide.current?.focus({ preventScroll: true });
  guide.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
}
