// Keep the 1.8 simulator's event keys, including its fallback for fixtures without an ID.
export const eventKey = (game) =>
  String(game.eventId ?? [game.date, ...game.teams.map((t) => t.id)].join("-"));

export function cleanOutcomes(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(
        ([key, outcome]) =>
          /^[\dT:Z.+-]{1,80}$/.test(key) && ["H", "D", "A"].includes(outcome),
      )
      .slice(0, 500),
  );
}

export const scenarioLimit = 5;

export function cleanScenarios(value) {
  const scenarios = [];
  if (!Array.isArray(value)) return scenarios;
  for (const item of value) {
    const name = typeof item?.name === "string" && item.name.trim();
    if (!name || name.length > 32 || scenarios.some((s) => s.name === name))
      continue;
    const outcomes = cleanOutcomes(item.outcomes);
    if (Object.keys(outcomes).length) scenarios.push({ name, outcomes });
    if (scenarios.length === scenarioLimit) break;
  }
  return scenarios;
}
