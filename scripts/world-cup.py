"""Build Ludos World Cup snapshots from the public ESPN soccer feeds.
Pass a cache directory to reuse previously downloaded scoreboards and reports.
"""
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from datetime import date
import sys, json, re, gzip, subprocess

root=Path(__file__).resolve().parents[1]
out=root/"src/pages/international"
cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
base="https://site.api.espn.com/apis/site/v2/sports/soccer/"
regions=["uefa","afc","caf","conmebol","concacaf","ofc","playoff"]
leader_ids={str(p["id"]) for f in (root/"public/players").glob("*.json") for p in json.loads(f.read_text())["players"]}
profiles={}
directory={}
schedule=[]
standings={}
rounds={"round-of-32":"Round of 32","round-of-16":"Round of 16","quarterfinals":"Quarter-finals","semifinals":"Semi-finals","3rd-place-match":"Third-place match","final":"Final"}
round_number={"first-round":1,"second-round":2,"third-round":3,"fourth-round":4,"fifth-round":5}
keys=["gamesPlayed","wins","ties","losses","pointsFor","pointsAgainst","points"]
def save(file,data):
    file.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n")
def load(file,url):
    path=cache/file
    if not path.exists():
        data=json.loads(subprocess.check_output(["curl","--compressed","-fsSL","--retry","2",url]))
        save(path,data)
    return json.loads(path.read_text())
def summary(event):
    key=event["id"]
    path=cache/("roster"+key+".gz")
    if path.exists():
        return json.load(gzip.open(path))
    data=load("summary"+key,base+code+"/summary?event="+key)
    return {k:data.get(k) for k in ["rosters","gameInfo"]}
def club(t):
    tm=t["team"]
    return {"USVI":"VIR"}.get(tm["abbreviation"],tm["abbreviation"])
def group_name(c):
    return c.get("group",{}).get("name","").split("Group ")[-1]
def round_title(slug):
    return rounds.get(slug,slug.replace("-"," ").title())

for region in ["world"]+regions:
    finals=region=="world"
    code="fifa.world" if finals else "fifa.wcq.ply" if region=="playoff" else "fifa.worldq."+region
    edition="world-2026" if finals else "qual-"+region
    events=[]
    for year in ([2026] if finals or region=="playoff" else range(2023,2027)):
        board=load(code if finals else region+str(year),base+code+"/scoreboard?dates="+str(year)+"&limit=1000")
        events.extend(e for e in board["events"] if e["status"]["type"]["completed"] and "CANCEL" not in e["status"]["type"]["name"])
    events.sort(key=lambda e:e["date"])
    # Some early Concacaf fixtures lack group tags. Resolve groups through
    # their known opponents in that same round.
    known={}
    for _ in range(5):
        for event in events:
            if region!="concacaf" or event["season"]["slug"]!="second-round":continue
            c=event["competitions"][0]
            a,b=map(club,c["competitors"])
            group=group_name(c) or known.get(a) or known.get(b)
            if group:known[a]=known[b]=group
    published={}
    if region not in ["ofc","playoff"]:
        table=load("fifa.world-table" if finals else region+"-stand","https://site.api.espn.com/apis/v2/sports/soccer/"+code+"/standings"+("?season=2026" if finals else ""))
        for child in table.get("children",[]):
            entries=[]
            for t in child["standings"]["entries"]:
                stats={x["name"]:int(x["value"]) for x in t["stats"] if x["name"] in keys+["rank"]}
                entries.append((stats.get("rank",99),[club(t)]+[stats[k] for k in keys]))
            published[frozenset(row[0] for rank,row in entries)]=[row for rank,row in sorted(entries)]
    teams={}
    games=[]
    data={"players":{},"matches":{},"shapes":{}}
    stages={}
    groups=defaultdict(dict)
    counts=Counter()
    with ThreadPoolExecutor(4) as pool:
        for event,report in zip(events,pool.map(summary,events)):
            c=event["competitions"][0]
            slug=event["season"]["slug"]
            pair=sorted(c["competitors"],key=lambda t:t["homeAway"]!="home")
            a,b=map(club,pair)
            for t in pair:teams[club(t)]=[t["team"]["displayName"]]
            letter=group_name(c)
            if region=="concacaf" and slug=="second-round":letter=known.get(a,"C")
            if region=="conmebol":letter="CONMEBOL"
            group=(str(round_number[slug])+" · "+letter if slug in round_number and letter else letter) or None
            score=[int(t["score"]) for t in pair]
            key=event["id"]
            info=report.get("gameInfo") or {}
            stage=round_title(slug)
            if group:
                for i,side in enumerate([a,b]):
                    row=groups[group].setdefault(side,[side,0,0,0,0,0,0,0])
                    diff=score[i]-score[1-i]
                    row[1]+=1
                    row[2 if diff>0 else 3 if diff==0 else 4]+=1
                    row[5]+=score[i]
                    row[6]+=score[1-i]
                    row[7]+=3 if diff>0 else int(diff==0)
                    counts[group,side]+=1
                stage=max(counts[group,a],counts[group,b]) if finals else event["date"][:7]
            else:stages[stage]=[stage]
            game=dict(id=key,date=event["date"],home=a,away=b,group=group,stage=stage,result=score,venue=c.get("venue",{}).get("fullName"))
            if all(t.get("shootoutScore")!=None for t in pair):game["pen"]=[int(t["shootoutScore"]) for t in pair]
            if info.get("attendance"):game["attendance"]=info["attendance"]
            if info.get("officials"):game["referee"]=info["officials"][0].get("displayName")
            for detail in c.get("details",[]):
                if detail.get("shootout") or not (detail.get("scoringPlay") or detail.get("redCard")):continue
                players=detail.get("athletesInvolved",[])
                if not players:continue
                p=players[0]
                minute=re.findall(r"\d+",detail.get("clock",{}).get("displayValue",""))
                event_team=next((club(t) for t in pair if t["team"]["id"]==detail.get("team",{}).get("id")),None)
                game.setdefault("events",[]).append(dict(type="redCards" if detail.get("redCard") else "scorers",kind="OWN" if detail.get("ownGoal") else "PENALTY" if detail.get("penaltyKick") else "SCORED",player=p.get("displayName"),playerId=str(p.get("id")),team=event_team,minute=int(minute[0]) if minute else "–",added=int(minute[1]) if len(minute)>1 else None))
            sheets=[]
            shapes=[]
            for t in pair:
                roster=next((r for r in report.get("rosters") or [] if r["team"]["id"]==t["team"]["id"]),{})
                rows=[]
                for player in roster.get("roster",[]):
                    person=player["athlete"]
                    pid=str(person["id"])
                    position=player.get("position",{}).get("abbreviation","")
                    role="GOALKEEPER" if position in ["G","GK"] else "MIDFIELDER" if "M" in position else "DEFENDER" if "D" in position or "B" in position else "FORWARD"
                    data["players"][pid]=person["displayName"]
                    starter=bool(player.get("starter"))
                    rows.append([pid,player.get("jersey"),role,starter,position])
                    if pid in leader_ids:
                        row=profiles.setdefault(pid,{}).setdefault(edition,[club(t),0,0,0])
                        row[1 if starter else 2]+=1
                        row[3]+=sum(e["playerId"]==pid and e["type"]=="scorers" and e["kind"]!="OWN" for e in game.get("events",[]))
                sheets.append(rows)
                shapes.append([None,None,roster.get("formation")])
            if all(sheets):
                data["matches"][key]=sheets
                data["shapes"][key]=shapes
            games.append(game)
            schedule.append({k:v for k,v in game.items() if k not in ["events","attendance","referee"]}|{"edition":edition})
    tables={}
    for label,rows in groups.items():
        tables[label]=published.get(frozenset(rows),sorted(rows.values(),key=lambda r:(-r[7],r[6]-r[5],-r[5],r[0])))
    for label,rows in tables.items():
        for rank,row in enumerate(rows,1):
            if row[0] not in standings or standings[row[0]]["edition"]==edition:
                standings[row[0]]=dict(edition=edition,group=label,rank=rank,points=row[-1])
    for team in teams:standings.setdefault(team,dict(edition=edition))
    save(out/(edition+".json"),dict(teams=teams,groups=tables,games=games,rounds=stages,updated=date.today().isoformat()))
    save(out/"lineups"/(edition+".json"),data)
    directory.update(teams)
    print(edition,len(games),len(data["matches"]),len(teams))
save(root/"src/data/worldProfiles.json",profiles)
save(out/"worldSchedule.json",dict(teams=directory,games=schedule,standings=standings))
save(root/"src/data/worldCodes.json",sorted(directory))
