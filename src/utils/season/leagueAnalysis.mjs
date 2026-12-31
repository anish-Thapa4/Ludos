import { leagueRankings } from "./leagueInsights.mjs";
import { rows } from "./standings.mjs";

// Compare clubs after equal numbers of games. The position is the Insights
// table at the end of the local day, including simultaneous fixtures.
export function clubProgress(table, results, id) {
  return results.flatMap(({ game, day }) => {
    if (!game.teams.some((team) => team.id === id)) return [];
    const ranked = leagueRankings(table, results, { through: day });
    const i = ranked.findIndex((row) => row.team.id === id);
    const { points, gd, goals, against, clean } = ranked[i];
    return [{ points, gd, goals, against, clean, position: i + 1, game }];
  });
}

export function leagueBalance(results) {
  if (!results.length) return null;
  let goals = 0,
    homeWins = 0,
    draws = 0,
    narrow = 0;
  for (const {
    game: {
      teams: [home, away],
    },
  } of results) {
    const margin = home.score - away.score;
    goals += Number(home.score) + Number(away.score);
    homeWins += Number(margin > 0);
    draws += Number(margin === 0);
    narrow += Number(Math.abs(margin) === 1);
  }
  const count = results.length;
  return {
    count,
    goals: goals / count,
    homeWins: homeWins / count,
    awayWins: (count - draws - homeWins) / count,
    draws: draws / count,
    narrow: narrow / count,
  };
}

function clubScore(game, id) {
  const side = game.teams[0].id === id ? 0 : 1;
  const conceded = Number(game.teams[1 - side].score);
  return { margin: game.teams[side].score - conceded, conceded };
}

// Preserve the evidence behind every record. Equal runs keep the most recent
// instance while matches tied for a largest margin are all included.
function record({ team, matches }, metric) {
  const scores = matches.map((g) => clubScore(g, team.id));
  if (metric === "gain" || metric === "drop") {
    if (scores.length < 10) return null;
    const points = (block) =>
      block.reduce(
        (sum, { margin }) => sum + (margin > 0 ? 3 : margin === 0 ? 1 : 0),
        0,
      );
    const before = points(scores.slice(-10, -5)),
      after = points(scores.slice(-5));
    return {
      team,
      matches: matches.slice(-10),
      value: after - before,
      before,
      after,
    };
  }
  if (metric === "win" || metric === "loss") {
    const sign = metric === "win" ? 1 : -1;
    const value = Math.max(...scores.map(({ margin }) => sign * margin));
    if (value <= 0) return null;
    return {
      team,
      matches: matches.filter((_, i) => sign * scores[i].margin === value),
      value,
    };
  }
  let run = 0,
    value = 0,
    end = 0;
  scores.forEach(({ margin, conceded }, i) => {
    const counts =
      metric === "wins"
        ? margin > 0
        : metric === "unbeaten"
          ? margin >= 0
          : conceded === 0;
    run = counts ? run + 1 : 0;
    if (run >= value) {
      value = run;
      end = i + 1;
    }
  });
  return value
    ? { team, matches: matches.slice(end - value, end), value }
    : null;
}

export function leagueRecords(rankings, metric) {
  const sign = metric === "drop" ? 1 : -1;
  return rankings
    .map((row) => record(row, metric))
    .filter(Boolean)
    .sort(
      (a, b) =>
        sign * (a.value - b.value) || a.team.name.localeCompare(b.team.name),
    );
}

// The five domestic leagues play each opponent twice. Keep provider points
// (including sanctions), and allow every tie-break to go either way. Rivals'
// ceilings are independent so these bounds can be wider than actual outcomes.
export function raceBounds(table, target) {
  const games = 2 * (table.length - 1);
  if (
    target < 1 ||
    target >= table.length ||
    table.some(
      (t) =>
        !/^\d+$/.test(t.stats[1]) ||
        +t.stats[1] > games ||
        !/^-?\d+$/.test(t.stats[8]),
    )
  )
    return [];
  const clubs = rows(table).map(({ pts, played }, i) => ({
    team: table[i],
    points: pts,
    left: games - played,
    maximum: pts + 3 * (games - played),
  }));
  return clubs.map((club) => {
    const rivals = clubs
      .filter((r) => r !== club)
      .sort((a, b) => b.maximum - a.maximum);
    const best = 1 + rivals.filter((r) => r.points > club.maximum).length;
    const worst = 1 + rivals.filter((r) => r.maximum >= club.points).length;
    const threshold = rivals[target - 1].maximum + 1;
    // A side cannot drop exactly one point from its maximum.
    const safe = Math.max(
      club.points,
      threshold === club.maximum - 1 ? club.maximum : threshold,
    );
    return {
      ...club,
      best,
      worst,
      needed: safe > club.maximum ? null : safe - club.points,
    };
  });
}
