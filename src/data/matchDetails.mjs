// Extracts goals, cards and team stats from ESPN payloads into the
// small shape the game detail sheet renders. Used both live (summary
// keyEvents + boxscore) and by the snapshot updater (scoreboard
// details + competitors), which name the same fields differently.

// Stat names kept from the boxscore, in the sheet's display order.
const statNames = [
  "possessionPct",
  "totalShots",
  "shotsOnTarget",
  "wonCorners",
  "foulsCommitted",
  "saves",
  "offsides",
  "yellowCards",
  "redCards",
  "totalPasses",
  "accuratePasses",
  "totalCrosses",
  "accurateCrosses",
  "totalTackles",
  "effectiveTackles",
  "interceptions",
  "totalClearance",
  "blockedShots",
];

/**
 * Player name for an event, trying every field ESPN has used across
 * the summary and scoreboard payloads. Cards in older scoreboard
 * details sometimes carry none of them; the sheet then falls back to
 * the club name.
 * @param {object} event Raw ESPN key event / detail entry.
 * @returns {string|undefined}
 */
const playerName = (event) =>
  event.athletesInvolved?.[0]?.displayName ??
  event.participants?.[0]?.athlete?.displayName ??
  event.athlete?.displayName ??
  event.player?.displayName;

/**
 * Normalizes ESPN events and team stats into { goals, cards, stats }.
 * @param {Array<object>} events keyEvents (summary) or details (scoreboard).
 * @param {Array<object>} teams boxscore teams or scoreboard competitors;
 *   each carries team.id and a statistics array.
 * @returns {{ goals: Array<object>|undefined, cards: Array<object>,
 *   substitutions:Array<object>, stats: Record<string, Record<string, string>> }}
 */
export function matchDetails(events, teams) {
  /** @type {Record<string, Record<string, string>>} */
  const stats = {};
  for (const team of teams ?? []) {
    stats[team.team.id] = Object.fromEntries(
      (team.statistics ?? [])
        .filter(
          (stat) =>
            statNames.includes(stat.name) &&
            stat.displayValue != null &&
            String(stat.displayValue).trim() !== "",
        )
        .map((stat) => [stat.name, stat.displayValue]),
    );
  }
  // ESPN reports 0.0/0.0 possession when it has no data; drop it so
  // neither the saved records nor the sheet show a fake 0%–0% split.
  const possession = Object.values(stats).map((values) =>
    Number(values.possessionPct),
  );
  if (possession.length && possession.every((value) => value === 0))
    for (const values of Object.values(stats)) delete values.possessionPct;

  const goals = events
    ?.filter((event) => event.scoringPlay && !event.shootout)
    .map((event) => ({
      team: event.team?.id,
      name: playerName(event),
      minute: event.clock?.displayValue,
      kind: event.ownGoal
        ? "OG"
        : event.penaltyKick || /penalty/i.test(event.type?.text)
          ? "pen"
          : undefined,
    }));

  const rawCards = (events ?? [])
    .filter(
      (event) =>
        event.yellowCard ||
        event.redCard ||
        /yellow-card|red-card/.test(event.type?.type),
    )
    .map((event) => ({
      team: event.team?.id,
      name: playerName(event),
      minute: event.clock?.displayValue,
      kind:
        event.redCard || event.type?.type === "red-card"
          ? "Red card"
          : "Yellow card",
    }));
  // A second yellow arrives as a yellow and a red for the same player
  // in the same minute; keep only the red so the timeline does not
  // double-count one dismissal. Exact duplicates go too.
  const cards = rawCards.filter((card, index) => {
    const same = (other) =>
      other.team === card.team &&
      other.name === card.name &&
      other.minute === card.minute;
    if (
      card.kind === "Yellow card" &&
      rawCards.some((other) => same(other) && other.kind === "Red card")
    )
      return false;
    return (
      rawCards.findIndex((other) => same(other) && other.kind === card.kind) ===
      index
    );
  });

  // ESPN lists the incoming player first, followed by the player replaced.
  const substitutions = (events ?? []).flatMap((event) => {
    if (event.type?.type !== "substitution") return [];
    const [on, off] = (event.participants ?? []).map((p) => p.athlete);
    return on?.displayName && off?.displayName
      ? [
          {
            team: event.team?.id,
            minute: event.clock?.displayValue,
            kind: "Substitution",
            name: on.displayName,
            off: off.displayName,
            onId: on.id,
            offId: off.id,
          },
        ]
      : [];
  });
  return { goals, stats, cards, substitutions };
}

// Match older archives without ESPN IDs by UTC day and home/away order.
export const fixtureKey = (game) =>
  [game.date.slice(0, 10), ...game.teams.map((team) => team.id)].join(":");

/**
 * Builds the saved-details index for one competition-season: fixture
 * key → { goals, cards, stats, eventId, venue } for finished games
 * whose ESPN event can be matched with confidence.
 * @param {Array<object>} games Normalized fixtures for the season.
 * @param {Array<object>} events Raw ESPN scoreboard events.
 * @returns {Record<string, object>}
 */
export function detailsIndex(games, events) {
  const byGame = new Map();
  for (const event of events) {
    const match = event.competitions?.[0];
    if (!match?.competitors?.length) continue;
    const teams = match.competitors.map((competitor) => competitor.team);
    byGame.set(fixtureKey({ date: event.date, teams }), event);
  }
  const index = {};
  for (const game of games) {
    if (!game.done) continue;
    const key = fixtureKey(game);
    const event = byGame.get(key);
    if (!event || (game.eventId && game.eventId !== event.id)) continue;
    const match = event.competitions[0];
    const data = matchDetails(match.details, match.competitors);
    // Never show an incomplete or mismatched list of scorers.
    if (
      !game.teams.every(
        (team) =>
          data.goals?.filter((goal) => goal.team === team.id && goal.name)
            .length === Number(team.score),
      )
    )
      delete data.goals;
    // Even a sparse scoreboard can restore the event ID for an older archive.
    index[key] = { ...data, eventId: event.id, venue: match.venue?.fullName };
  }
  return index;
}
