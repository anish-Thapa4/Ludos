"""Refresh roster nationality by ESPN athlete ID, independently of club location."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
clubs = {}
for code in sys.argv[1:] or ["eng.1","ger.1","ita.1","esp.1","fra.1","uefa.champions","uefa.europa","uefa.europa.conf","usa.1"]:
    for team in json.loads((root / "snapshots" / (code+".json")).read_text())["table"]:
        clubs.setdefault(team["id"],code)


def roster(team):
    url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{clubs[team]}/teams/{team}/roster"
    try:
        raw = subprocess.check_output(["curl","--compressed","-fsL","--max-time","20",url])
        return json.loads(raw).get("athletes",[])
    except (ValueError,subprocess.CalledProcessError):
        return []


target = root / "src/data/playerCountries.json"
countries = json.loads(target.read_text()) if target.exists() else {}
names = {}
with ThreadPoolExecutor(max_workers=3) as pool:
    for players in pool.map(roster, clubs):
        for player in players:
            code = (player.get("citizenshipCountry") or {}).get("abbreviation")
            if code:
                names[code]=player.get("citizenship")
                countries[player["id"]] = code
if countries:
    target.write_text(json.dumps(countries,sort_keys=True,separators=(",",":"))+"\n")
print(len(countries), sorted(names.items()))
