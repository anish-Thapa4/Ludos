// ESPN scoreboard and match summary use different names for the same fields.
export function matchDetails(events, teams) {
  const stats = {};
  for (const team of teams ?? []) {
    stats[team.team.id] = Object.fromEntries(
      (team.statistics ?? [])
        .filter((stat) =>
          [
            "possessionPct",
            "totalShots",
            "shotsOnTarget",
            "wonCorners",
            "foulsCommitted",
            "saves",
            "offsides",
            "yellowCards",
          ].includes(stat.name),
        )
        .map((stat) => [stat.name, stat.displayValue]),
    );
  }
  const goals = events
    ?.filter((e) => e.scoringPlay && !e.shootout)
    .map((e) => ({
      team: e.team?.id,
      name:
        e.athletesInvolved?.[0]?.displayName ??
        e.participants?.[0]?.athlete?.displayName,
      minute: e.clock?.displayValue,
      kind: e.ownGoal
        ? "OG"
        : e.penaltyKick || /penalty/i.test(e.type?.text)
          ? "pen"
          : undefined,
    }));
  const cards = events
    ?.filter(
      (e) =>
        e.yellowCard || e.redCard || /yellow-card|red-card/.test(e.type?.type),
    )
    .map((e) => ({
      team: e.team?.id,
      name:
        e.athletesInvolved?.[0]?.displayName ??
        e.participants?.[0]?.athlete?.displayName,
      minute: e.clock?.displayValue,
      kind:
        e.redCard || e.type?.type === "red-card" ? "Red card" : "Yellow card",
    }));
  return { goals, stats, cards };
}

// Match older archives without ESPN IDs by UTC day and home/away order.
export const fixtureKey = (game) =>
  [game.date.slice(0, 10), ...game.teams.map((t) => t.id)].join(":");

export function detailsIndex(games, events) {
  const byGame = new Map();
  for (const event of events) {
    const match = event.competitions?.[0];
    if (!match?.competitors?.length) continue;
    const teams = match.competitors.map((t) => t.team);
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
        (t) =>
          data.goals?.filter((g) => g.team === t.id && g.name).length ===
          Number(t.score),
      )
    )
      delete data.goals;
    if (
      data.goals ||
      Object.values(data.stats).some((values) => Object.keys(values).length)
    )
      index[key] = { ...data, eventId: event.id, venue: match.venue?.fullName };
  }
  return index;
}
