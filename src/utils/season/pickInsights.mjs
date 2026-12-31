// The history is newest first. Only picks with a confirmed score affect form.
export function pickSummary(history) {
  const settled = history.filter((p) => p.points != null);
  let streak = 0;
  let best = 0;
  let hits = 0;
  let points = 0;
  for (const p of settled.toReversed()) {
    points += p.points;
    if (p.points > 0) {
      hits++;
      best = Math.max(best, ++streak);
    } else streak = 0;
  }
  return {
    points,
    streak,
    best,
    accuracy: settled.length ? Math.round((100 * hits) / settled.length) : null,
    recent: settled.slice(0, 5),
  };
}

// Quote all cells, including commas and embedded quotes in team names.
// Spreadsheet apps can evaluate formulas even when the cell is quoted.
export function csvCell(value) {
  const text = String(value ?? "");
  const guard = /^\s*[=+@\-＝＋＠－]|^[\t\r\n]/.test(text) ? "'" : "";
  return '"' + guard + text.replaceAll('"', '""') + '"';
}

export function picksCSV(picks) {
  const rows = [
    [
      "Season",
      "Competition",
      "Kickoff (UTC)",
      "Home",
      "Away",
      "Home pick",
      "Away pick",
      "Home goals",
      "Away goals",
      "Points",
    ],
    ...picks.map((p) => [
      p.season,
      p.competition,
      new Date(p.date).toISOString(),
      p.home,
      p.away,
      p.pickHome,
      p.pickAway,
      p.points == null ? null : p.game.teams[0].score,
      p.points == null ? null : p.game.teams[1].score,
      p.points,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
