"""Sweep the actual reflector carriage against its recess and both shutters.

Use centimetres in the cell's own coordinate system. A cylinder enclosing
the rotating cartridge and a 78 cm sphere must both clear every triangle.
"""
from functools import lru_cache
from math import hypot
from pathlib import Path
import json
import runpy
import struct
import subprocess

adapter = runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe = adapter['build']()
cells = {}
lines = (adapter['private']/'RiftParts.inl').read_text().splitlines()
for index,line in enumerate(line for line in lines if line.startswith('{')):
    level, kind, slot, name, *_ = line[1:].split(', ')
    if kind.endswith(('Hatch', 'Mirror')):
        cells[index] = (kind.split('::')[1], int(slot), name.split('"')[1])

@lru_cache(None)
def mesh(asset):
    return json.loads((adapter['work'].parent/'OTRift/Raw'/(asset+'.json')).read_bytes())

def boxes(asset, transform=lambda v:v):
    data = mesh(asset)
    verts = [transform(v) for v in data['v']]
    for a,b,c in data['tri']:
        axes = list(zip(verts[a],verts[b],verts[c]))
        dx,y,z = axes
        # A triangle's AABB is deliberately conservative.
        near = lambda a:max(0.,min(a),-max(a))
        yield min(dx),max(dx),hypot(near(y),near(z))

@lru_cache(None)
def cartridge(asset):
    clearance = min(hypot(max(0.,lo-50.6,50.6-hi),r)-39 for lo,hi,r in boxes(asset))
    assert clearance > 1., ('ball vs cradle', asset, clearance)
    points = mesh(asset)['v']
    return min(x for x,y,z in points),max(x for x,y,z in points),max(hypot(y,z) for x,y,z in points)

@lru_cache(None)
def margin(body, obstacle, dx, dy, cos, sin):
    a,b,r = cartridge(body)
    def to_cell(v):
        x,y,z = v
        return dx+cos*x-sin*y,dy+sin*x+cos*y,z
    gap = 1e6
    for lo,hi,rad in boxes(obstacle,to_cell):
        gap = min(gap, max(a-hi,lo-b,rad-r), hypot(max(0.,lo-50.6,50.6-hi),rad)-39.)
    return gap

for level in range(1,9):
    samples = [str(i/100) for i in range(101)]
    frames = subprocess.check_output([exe,str(level),str(level-1),'--binary',*samples])
    ports = {}
    worst = 1e6
    for t,index,shown,x,y,z,i,j,k,w,*_ in struct.iter_unpack('=14d',frames):
        idx = int(index)
        if idx not in cells or not shown:
            continue
        kind,slot,asset = cells[idx]
        # Roll about the drum axis leaves the envelope unchanged.
        c,s = 1-2*(j*j+k*k),2*(i*j+w*k)
        if kind=='Hatch':
            ports[t,slot] = asset,x,y,z,c,s
        elif slot==0:
            cartridge(asset)
        else:
            for cell in [slot,slot+10,slot+20]:
                target,u,v,h,m,n = ports[t,cell]
                assert abs(z-h)<.01, (level,t,slot,'off rail')
                rel = ((u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s,c*m+s*n,c*n-s*m)
                gap = margin(asset,target,*(round(v,5) for v in rel))
                assert gap>.4, (level,t,slot,cell,gap)
                worst = min(worst,gap)
    if level>1:
        assert worst<1e6
        print(f'{level} minimum sampled carriage clearance {worst:.2f} cm')
