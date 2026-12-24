// Merge the goals and assists lists by athlete ID, retaining each list’s original rank.
export function normalizePlayers(payload) {
  const byId = new Map();
  for (const cat of payload?.stats || []) {
    const key =
      cat.name === "goalsLeaders"
        ? "goals"
        : cat.name === "assistsLeaders"
          ? "assists"
          : null;
    if (!key) continue;
    (cat.leaders || []).forEach((l, i) => {
      const a = l.athlete || {};
      if (!a.id) return;
      const p = byId.get(a.id) || {
        id: a.id,
        name: a.displayName || a.shortName || "",
        teamId: a.team?.id || "",
        team: a.team?.displayName || "",
        apps: 0,
        goals: 0,
        assists: 0,
      };
      for (const s of a.statistics || []) {
        if (s.name === "appearances") p.apps = Number(s.value) || 0;
        if (s.name === "totalGoals") p.goals = Number(s.value) || 0;
        if (s.name === "goalAssists") p.assists = Number(s.value) || 0;
      }
      p[key + "Rank"] = i + 1;
      byId.set(a.id, p);
    });
  }
  return [...byId.values()].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps,
  );
}
// leagues: [{code, name, players}] -> one cross-league race.
export function goldenBoot(leagues) {
  return leagues
    .flatMap((l) =>
      l.players.map((p) => ({ ...p, code: l.code, league: l.name })),
    )
    .sort(
      (a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps,
    )
    .slice(0, 50);
}

// Recover a stale saved ID only when the same club and name identify one player.
export function playerRecords(rows, id, saved) {
  const direct = rows.filter((p) => String(p.id) === id);
  if (direct.length || !saved) return direct;
  const matches = rows.filter(
    (p) => String(p.teamId) === saved.teamId && p.name === saved.name,
  );
  return new Set(matches.map((p) => p.id)).size === 1 ? matches : [];
}
