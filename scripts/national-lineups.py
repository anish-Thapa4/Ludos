"""Refresh compact international lineups from UEFA after international.mjs."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1] / "src/pages/international"
cache = Path(tempfile.gettempdir()) / "ludos-lineups"
cache.mkdir(exist_ok=True)
output = root / "lineups"
output.mkdir(exist_ok=True)


def get_match(match):
    target = cache / (match + ".json")
    try:
        if not target.exists():
            content = subprocess.check_output([
                "curl", "--compressed", "-fsL", "--max-time", "20",
                "https://match.uefa.com/v5/matches/" + match + "/lineups"
            ])
            data = json.loads(content)
        else:
            data = json.loads(target.read_text())
        if not data.get("homeTeam", {}).get("field"):
            return None
        if not target.exists():
            target.write_bytes(content)
        return data
    except (ValueError, subprocess.CalledProcessError):
        return None


def shape(team):
    # A depth difference of 66 on UEFA's 1000-unit pitch keeps staggered
    # fullbacks and centre backs in one line, separate from midfield.
    starters = team["field"]
    if len(starters) != 11 or any(not p.get("fieldCoordinate") for p in starters):
        return None
    points = [p["fieldCoordinate"] for p in starters]
    lines = []
    for index in sorted(range(11), key=lambda i: points[i]["y"]):
        if not lines or points[index]["y"] - points[lines[-1][0]]["y"] > 66:
            lines.append([])
        lines[-1].append(index)
    if len(lines[0]) != 1 or len(lines) < 3:
        return None
    return [sorted(line, key=lambda i: points[i]["x"]) for line in lines]


for file in sorted(root.glob("*.json"), reverse=True):
    if not file.stem.startswith(("nations-","euro-")):continue
    games = json.loads(file.read_text())["games"]
    ids = [str(game["id"]) for game in games if game["result"]]
    if not ids:
        continue
    path = output / file.name
    result = json.loads(path.read_text()) if path.exists() else {"players": {}, "matches": {}}
    result.setdefault("shapes", {})
    ids = [key for key in ids if key not in result["shapes"]]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for key, data in zip(ids, pool.map(get_match, ids)):
            if not data:
                continue
            teams = []
            shapes = []
            for side in ["homeTeam", "awayTeam"]:
                team = data[side]
                coaches = team.get("coaches", [])
                manager = coaches[0]["person"]["translations"]["name"].get("EN") if coaches else None
                shapes.append([shape(team),manager])
                rows = []
                for section in ["field","bench"]:
                    for entry in team.get(section, []):
                        player = entry["player"]
                        pid = str(player["id"])
                        result["players"][pid] = player["internationalName"]
                        rows.append([pid,entry.get("jerseyNumber"),player.get("nationalFieldPosition") or player.get("fieldPosition"),section=="field"])
                teams.append(rows)
            result["matches"][key] = teams
            result["shapes"][key] = shapes
    if result["matches"]:
        path.write_text(json.dumps(result, ensure_ascii=False, separators=(",",":"))+"\n")
    print(file.stem, len(result["matches"]), flush=True)
