"""Probe the narrow IV/V landing inserts against the exported knee rails.

This is a local contact test. It does not infer clearance of arbitrary
triangles elsewhere in the machinery.
"""
import json
import runpy
import struct
import subprocess
from functools import lru_cache
from pathlib import Path

adapter = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))
exe = adapter["build"]()
rows = []
for name in ("RiftParts", "RiftSkin"):
    for line in (adapter["private"] / (name + ".inl")).read_text().splitlines():
        if line.startswith("{"):
            _, kind, index, mesh, *_ = line[1:].split(", ")
            rows.append((kind.split("::")[1], int(index), mesh.split('"')[1]))

@lru_cache(maxsize=None)
def vertices(asset):
    path = adapter["work"].parent / "OTRift/Raw" / (asset + ".json")
    return json.loads(path.read_bytes())["v"]

def rotate(q, x, y, z):
    i,j,k,w = q
    a,b,c = 2*(j*z-k*y),2*(k*x-i*z),2*(i*y-j*x)
    return x+w*a+j*c-k*b, y+w*b+k*a-i*c, z+w*c+i*b-j*a

def key_margin(x, y, z):
    # Shape in socket.cjs, converted from metres to UE cm. The nose
    # chamfer and sloping bevel both matter near the outboard catches.
    bevel = min(3.132, 52.05-abs(z))
    return max(abs(x+228.3)-47.15-bevel, abs(y)-140.8-bevel,
               abs(z)-52.05, (abs(x+228.3)+abs(y)-170.55)/2**.5-bevel)

for stage, t in [(4,1), (5,.68), (5,1)]:
    data = subprocess.check_output([exe,str(stage),str(stage-1),"--binary",str(t)])
    keys, rails, mirror = {}, [], []
    for row in struct.iter_unpack("=14d",data):
        _,i,shown,*pose = row
        kind,index,mesh = rows[int(i)]
        if not shown: continue
        if kind=="Yoke" and index>=4: keys[index-4]=pose
        elif kind=="Knee" and index//100==stage: rails.append((pose,mesh))
        elif kind=="Mirror" and index==stage-1: mirror.append((pose,mesh))
    assert len(keys)==4 and rails and mirror
    for lane, key in sorted(keys.items()):
        a,b,c,d = key[3:7]
        def margins(parts):
            for p,mesh in parts:
                for vertex in vertices(mesh):
                    x,y,z = rotate(p[3:7],*vertex)
                    local = rotate((-a,-b,-c,d),x+p[0]-key[0],y+p[1]-key[1],z+p[2]-key[2])
                    yield key_margin(*local)
        contact = min(margins(rails))
        clearance = min(margins(mirror))
        print(f"{stage} {t:.0%} lane {lane} contact {-contact:.2f} cm, mirror margin {clearance:.2f} cm")
        assert -7 < contact < 0 and clearance > 0, (stage,t,lane,contact,clearance)
