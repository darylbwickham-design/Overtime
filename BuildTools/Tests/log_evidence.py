"""Extract anonymous event timings and warning rates from Classic playtest logs."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from datetime import datetime

EVENTS = {
    'world': 'LoadMap(/Game/FactoryGame/Map/GameLevel01/Persistent_Level)',
    'save': 'World Serialization (save)',
    'saved': 'Write To Disk: ',
    'load': 'World Serialization (load)',
    'landing': 'Outpost landing: muted ',
    'replace': 'Outpost landing: replacing ',
    'release': 'Outpost landing: releasing initialisation',
    'queue33': 'pod sequence complete, queuing Exp33',
    'kit': 'Outpost kit available=',
    'exp33': 'ADA playback Exp33',
    'exp34': 'ADA playback Exp34',
    'submit': 'Native ADA probe: submitted Exp34',
    'native': 'subtitle and Exp34 playback started',
    'fallback': 'Native ADA probe: subtitle did not start',
    'end': 'Native ADA probe: message ended',
    'drill': 'Swatch HWFieldDrill_',
    'session': 'Cleaning up Steam session',
    'shutdown': 'LogExit: Exiting.',
    'restart': 'Game restarting within Steam client',
    'worker': 'reading address 0x00000000000002e4',
    'cleanup': 'reading address 0x0000000000000088',
}


def inspect(log):
    events = {}
    ingredient = []
    rejected = set()
    cleared = set()
    start = None
    for line in log.splitlines():
        if not re.match(r'^\[\d{4}\.', line):
            continue
        time = datetime.strptime(line[1:24], '%Y.%m.%d-%H.%M.%S:%f')
        if start is None:
            start = time
        elapsed = round((time-start).total_seconds(),3)
        for key,needle in EVENTS.items():
            if needle in line:
                events.setdefault(key,[]).append(elapsed)
        if ('Warning:' in line and re.search(r'ingredient|schematiccost|milestone.*cost|shoppinglist',line,re.I)):
            ingredient.append(elapsed)
        if 'Warning:' in line:
            rejected.update(re.findall(r"PostLoadGame, Recipe '(HW\w+)' can not be added",line))
            cleared.update(re.findall(r"Found a Recipe '/Script/Highwater\.(HW\w+)'.*Clearing the recipe",line))
    deltas={}
    for a,b in [('landing','exp33'),('replace','exp33'),('end','worker'),('session','cleanup'),
                ('save','worker'),('drill','worker'),('native','end'),
                ('replace','queue33'),('submit','fallback'),('submit','shutdown')]:
        if a in events and b in events:
            deltas[a+' to '+b] = round(events[b][-1]-events[a][-1],3)
    rate = None
    if len(ingredient)>1 and ingredient[-1]>ingredient[0]:
        rate = round((len(ingredient)-1)/(ingredient[-1]-ingredient[0]),2)
    return dict(events=events, intervalsSeconds=deltas, possibleHudWarnings=len(ingredient),
                warningsPerSecond=rate,rejectedRecipes=sorted(rejected),clearedRecipes=sorted(cleared))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('logs',type=Path,nargs='+')
    args=parser.parse_args()
    seen=set()
    for path in args.logs:
        paths=sorted(path.glob('*.log')) if path.is_dir() else [path]
        for file in paths:
            raw=file.read_bytes()
            key=hashlib.sha256(raw).hexdigest()
            if key in seen:
                continue
            seen.add(key)
            print(json.dumps(dict(log=file.name,sha256=key,**inspect(raw.decode('utf8','replace')))))
