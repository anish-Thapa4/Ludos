// Questions and key points use the stable lesson IDs in data/learn.mjs.
// The correct answer is the zero-based index into choices.
export const KEY_POINTS = {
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
    "Goal difference (GD) is goals scored minus goals conceded. Tie-breaks vary by competition.",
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
  "reading-trends": [
    "Read the chart from left to right. Each step adds one game for each club.",
    "A win adds three points, a draw adds one and a loss leaves the line flat.",
    "On a position chart, first place is at the top. Results elsewhere can move your team.",
  ],
  international: [
    "Clubs play in domestic leagues. National teams represent football associations, so club teammates can face each other.",
    "In the 2026–27 Nations League, teams play home and away in groups within four leagues.",
    "EURO qualifying decides places at the finals. A qualifying group is separate from a finals group.",
  ],
  "comparing-players": [
    "G+A adds goals and assists. It counts direct contributions to goals.",
    "Divide that total by appearances to compare players with different game counts.",
    "A substitute appearance counts as a game. The rate does not adjust for minutes played.",
  ],
  predictions: [
    "A correct score earns three points. A correct outcome with a different score earns one.",
    "Picks lock at kickoff. Only games with confirmed scores count in Reports.",
    "Confidence helps you review how well you judged a game. It never changes your score.",
  ],
};

export const CHECKS = {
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
  "reading-trends": [
    {
      question: "A club has 10 points after 5 matches. What is its PPG?",
      choices: ["0.5", "2", "5"],
      answer: 1,
      explanation: "Points per game is 10 divided by 5.",
    },
    {
      question: "A club draws 0–0. What changes?",
      choices: [
        "One point and one clean sheet",
        "Only goal difference",
        "Three points",
      ],
      answer: 0,
      explanation: "The draw earns one point and neither team conceded a goal.",
    },
  ],
  international: [
    {
      question:
        "How many group games does each team play in a four-team Nations League group?",
      choices: ["Three", "Four", "Six"],
      answer: 2,
      explanation: "Three opponents, each played at home and away.",
    },
    {
      question:
        "In the EURO 2024 finals, could a third-place group team advance?",
      choices: ["Yes", "No"],
      answer: 0,
      explanation:
        "The four best third-place teams joined the twelve first and second-place teams.",
    },
  ],
  "comparing-players": [
    {
      question: "Six goals and four assists in 20 games. What is G+A per game?",
      choices: ["0.3", "0.5", "2"],
      answer: 1,
      explanation: "Ten contributions divided by 20 appearances gives 0.5.",
    },
    {
      question: "Why set a minimum appearance count?",
      choices: [
        "To reduce the influence of one exceptional game",
        "To remove all substitutes",
      ],
      answer: 0,
      explanation:
        "A single great match can dominate a rate over very few appearances.",
    },
  ],
  predictions: [
    {
      question: "You pick 2–1 and the game ends 3–1. How many points?",
      choices: ["0", "1", "3"],
      answer: 1,
      explanation: "You picked the winning team but missed the score.",
    },
    {
      question:
        "You predicted four draws and saw one in those matches. What is the draw bias?",
      choices: ["−3", "+3", "0"],
      answer: 1,
      explanation: "Four predicted draws minus one actual draw gives +3.",
    },
  ],
};
