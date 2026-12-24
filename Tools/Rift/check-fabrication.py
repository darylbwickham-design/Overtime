"""Exercise the actual weld cues for every forward, parked and reverse stroke."""
import os
import json
import functools
from pathlib import Path
import runpy
import subprocess

exe = runpy.run_path(str(Path(__file__).with_name('check-motion.py')))['build']()
env = dict(os.environ, OT_CHECK_WELDS='1')
raw = Path(__file__).resolve().parents[4]/'tmp/OTRift/Raw'
if raw.is_dir():
    env['OT_WELD_LOCAL']='1'

def diff(a,b):
    return tuple(x-y for x,y in zip(a,b))

def dot(a,b):
    return sum(x*y for x,y in zip(a,b))

@functools.lru_cache(None)
def triangles(name):
    mesh=json.loads((raw/(name+'.json')).read_text())
    faces=[]
    for i,j,k in mesh['tri']:
        a,b,c=(mesh['v'][v] for v in (i,j,k))
        lower=[min(x)-.15 for x in zip(a,b,c)]
        upper=[max(x)+.15 for x in zip(a,b,c)]
        faces.append((lower,upper,a,diff(b,a),diff(c,a)))
    return faces

def attached(name,p):
    # Closest projected point must be on a real triangle within 1.5mm.
    for lo,hi,a,u,v in triangles(name):
        if not (lo[0]<=p[0]<=hi[0] and lo[1]<=p[1]<=hi[1] and lo[2]<=p[2]<=hi[2]):continue
        w=diff(p,a)
        uu,uv,vv,wu,wv=dot(u,u),dot(u,v),dot(v,v),dot(w,u),dot(w,v)
        det=uu*vv-uv*uv
        if det<1e-10:continue
        s,t=(wu*vv-wv*uv)/det,(wv*uu-wu*uv)/det
        if s>=-1e-6 and t>=-1e-6 and s+t<=1.000001 and dot(w,w)-wu*s-wv*t<=.15**2:return True
    return False

def sample(level, other, steps):
    out = subprocess.check_output([exe, str(level), str(other), *map(str, steps)],
                                  env=env, text=True)
    counts=[]
    tracks={}
    for line in out.splitlines():
        if line.startswith('trace '):
            _,index,name,*xyz=line.split()
            point=tuple(map(float,xyz))
            assert attached(name,point),(level,index,name,point)
            tracks.setdefault(index,[]).append(point[1 if level==1 else 2])
        else:
            counts.append(int(line.split()[2]))
    if raw.is_dir() and any(counts):
        assert sum(map(len,tracks.values()))==sum(counts)
        expected=[0,24,24,32,48,80,64,64,96][level]
        assert len(tracks)==expected,(level,len(tracks),expected)
        for index,travel in tracks.items():
            assert max(travel)-min(travel)>15,(level,index,travel)
            assert travel==sorted(travel) or travel==sorted(travel,reverse=True),(level,index,travel)
    assert len(counts) == len(steps)
    return counts

for stage in range(1, 9):
    forward = sample(stage, stage-1, [i/200 for i in range(201)])
    assert any(forward) and not forward[0] and not forward[-1], (stage, forward)
    assert not any(sample(stage, stage-1, [-i/50 for i in range(51)])), stage
    assert not any(sample(stage, stage, [i/50 for i in range(51)])), stage
    assert not any(sample(stage-1, stage, [i/50 for i in range(-50, 51)])), stage
    print(f'Rift {stage} | {sum(bool(n) for n in forward)} active samples | peak {max(forward)} welds')
