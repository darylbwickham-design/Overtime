"""Audit animation joins of adjacent stages going up and down, in platform cm.
Compare identical components at swap, ignoring meshes entirely under shader clipping.
Report missing components separately, as their mesh may change on commissioning.
"""
import runpy
from pathlib import Path
from collections import Counter
from math import dist,acos,degrees
import subprocess
import json
from rift_mesh_check import same_mesh
from functools import lru_cache
adapter=runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe=adapter['build']()
ids=[]
raw={}
for name in ('RiftParts.inl','RiftSkin.inl'):
    for line in (adapter['private']/name).read_text().splitlines():
        if line.startswith('{'):
            level,kind,index,asset,*_=line[1:].split(', ')
            asset=asset.split('"')[1]
            raw[asset]=adapter['work'].parent/('OTRift' if name=='RiftParts.inl' else 'OTDetails/OTRift')/'Raw'/(asset+'.json')
            ids.append((kind.split('::')[1],int(index),asset))
            
@lru_cache(maxsize=64)
def vertices(asset):
    return json.loads(raw[asset].read_bytes())['v']

@lru_cache(maxsize=512)
def top(asset,a,b,c):
    return max(a*i+b*j+c*k for i,j,k in vertices(asset))

def buried(key,pose):
    # Pivots can be below deck with most of the mesh still above the lip.
    # Project the complete vertex set before declaring a swap hidden.
    _,_,z,x,y,q,w,sx,sy,sz,clip=pose
    if clip < -1e6: return False
    return z+top(key[0][2],2*(x*q-w*y)*sx,2*(y*q+w*x)*sy,(1-2*(x*x+y*y))*sz) < clip+.1

# Re-exporting identical geometry from different transforms can leave a
# 1e-5 cm rounding difference in the JSON, and therefore a different hash.
# Check every vertex, normal, tri and UV before coalescing those identities.
canonical={}
for i,key in enumerate(ids):
    if key[0]!='Brace': continue
    other=canonical.setdefault(key[:2],key)
    if key!=other and same_mesh(raw[key[2]],raw[other[2]]):
        ids[i]=other

def frame(stage,other,t):
    count=Counter()
    result={}
    for line in subprocess.check_output([exe,str(stage),str(other),str(t)],text=True).splitlines():
        f=line.split()
        if not int(f[4]): continue
        key=ids[int(f[3])]
        pose=tuple(map(float,f[5:]))
        if min(pose[7:10])<=0: raise AssertionError((key,pose))
        result[key,count[key]]=pose
        count[key]+=1
    return result

def compare(a,b):
    out=frame(a,b,-1e-6)
    start=frame(b,a,0)
    common=out.keys()&start.keys()
    errors={}
    for key in common:
        x,y=out[key],start[key]
        pos=dist(x[:3],y[:3])
        angle=2*degrees(acos(min(1.,abs(sum(u*v for u,v in zip(x[3:7],y[3:7]))))))
        scale=max(abs(u-v) for u,v in zip(x[7:10],y[7:10]))
        if (pos>.2 or angle>.2 or scale>.001) and not (buried(key,x) and buried(key,y)):
            kind=key[0][0]
            errors[kind]=max(errors.get(kind,(0,0,0)),(pos,angle,scale))
    print(f'{a}->{b} common={len(common)}', *(f'{k}={p:.2f}cm/{r:.2f}deg/{s:.3f}' for k,(p,r,s) in sorted(errors.items())))
    def changes(keys):
        return ','.join(f'{k}*{n}' for k,n in sorted(Counter(x[0][0] for x in keys).items()))
    lost=[k for k in out.keys()-common if not buried(k,out[k])]
    gained=[k for k in start.keys()-common if not buried(k,start[k])]
    if lost or gained:
        print('  exposed changes -',changes(lost),'+',changes(gained))
    # Bay availability changes at a tier boundary, independently of the
    # machine. All other exposed additions or omissions need investigation.
    for k in lost+gained:
        if k[0][0]!='Bay':errors.setdefault(k[0][0],(0,0,0))

    return len(errors)

if __name__=='__main__':
    total=sum(compare(a,b) for n in range(8) for a,b in ((n,n+1),(n+1,n)))
    if total:raise SystemExit(f'{total} discontinuities to review')
