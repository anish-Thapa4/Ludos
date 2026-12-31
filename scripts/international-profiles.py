"""Link ESPN profiles to UEFA records with matching birth dates and names.
Only the provider IDs and competition totals are published.
"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import re
import subprocess
import tempfile
import unicodedata

root = Path(__file__).resolve().parents[1]
archive = root / "src/pages/international"
cache = Path(tempfile.gettempdir()) / "ludos-lineups"
people = defaultdict(lambda: defaultdict(set))
totals = defaultdict(dict)
rosters = {}
leaders = set()


def tokens(text):
    text = unicodedata.normalize("NFKD", text.casefold())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return tuple(re.findall(r"[^\W_]+", text))


for file in (root / "public/players").glob("*.json"):
    for p in json.loads(file.read_text())["players"]:
        leaders.add(str(p["id"]))
        rosters.setdefault(p["teamId"],file.stem)

for file in (archive / "lineups").glob("*.json"):
    if not file.stem.startswith(("nations-","euro-")):continue
    matches = json.loads(file.read_text())["matches"]
    for g in json.loads((archive / file.name).read_text())["games"]:
        if g["id"] not in matches:
            continue
        data = json.loads((cache / (g["id"]+".json")).read_text())
        for i, side in enumerate(["home","away"]):
            for entry in data[side+"Team"]["field"] + data[side+"Team"].get("bench", []):
                player = entry["player"]
                if player.get("birthDate"):
                    people[player["birthDate"]][str(player["id"])].add(tokens(player["internationalName"]))
            for pid, _, _, starter, *_ in matches[g["id"]][i]:
                row = totals[pid].setdefault(file.stem, [g[side],0,0,0])
                row[1] += int(starter)
                row[2] += int(not starter)
                row[3] += sum(str(e.get("playerId")) == pid and e["type"]=="scorers" and e.get("kind")!="OWN" for e in g.get("events", []))


def roster(team):
    url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{rosters[team]}/teams/{team}/roster"
    try:
        raw = subprocess.check_output(["curl","--compressed","-fsL","--max-time","20",url])
        return json.loads(raw).get("athletes",[])
    except (ValueError,subprocess.CalledProcessError):
        return []


target = root / "src/data/internationalProfiles.json"
links = json.loads(target.read_text()) if target.exists() else {}
links = {k:v["id"] for k,v in links.items() if k in leaders}
with ThreadPoolExecutor(max_workers=3) as pool:
    for players in pool.map(roster,rosters):
        for p in players:
            key = str(p["id"])
            if key not in leaders:
                continue
            names = {tokens(p.get(field) or "") for field in ("displayName","fullName")}
            day = (p.get("dateOfBirth") or "")[:10]
            ids = [pid for pid,variants in people[day].items() if variants.intersection(names) - {()}]
            if len(ids)==1:
                links[key] = ids[0]
result = {k:{"id":v,"stats":totals[v]} for k,v in links.items() if v in totals and list(links.values()).count(v)==1}
if result:
    target.write_text(json.dumps(result,sort_keys=True,separators=(",",":"))+"\n")
print(len(result), "linked profiles")
