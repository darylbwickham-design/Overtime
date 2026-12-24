"""Check both way-cover stacks using the actual outgoing and incoming strokes."""
from math import hypot
from pathlib import Path
import runpy
import struct
import subprocess

adapter=runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe=adapter['build']()
parts=[]
for name in ('RiftParts.inl','RiftSkin.inl'):
    for line in (adapter['private']/name).read_text().splitlines():
        if line.startswith('{'):
            _,kind,index,asset,*_=line[1:].split(', ')
            parts.append((kind.split('::')[1],int(index),asset.split('"')[1]))

def check(stage,adjacent,lower,upper):
    times=[lower+(upper-lower)*j/64 for j in range(65)]
    data=subprocess.check_output([exe,str(stage),str(adjacent),'--binary',*map(str,times)])
    frames={t:{} for t in times}
    for t,idx,show,x,y,z,*_ in struct.iter_unpack('=14d',data):
        kind,n,asset=parts[int(idx)]
        if kind=='PitDoor' or kind=='Crown':
            assert show
            frames[t][kind,n]=(hypot(x,y),z)
    for bank in (0,1):
        previous=None
        for t,row in frames.items():
            stack=[row['PitDoor',16+bank*12+j] for j in range(12)]
            for (r,z),(r1,z1) in zip(stack,stack[1:]):
                assert -.01<r1-r<134.52 and 6.79<z1-z<6.81
            radius=stack[0][0]
            if stage==4 or row['Crown',bank][1]>49.01:
                # innermost folded edge must clear even the rear key
                assert radius-73>4075 and abs(radius-4165.4)<.02
            if previous is not None:
                assert (radius-previous)*(1 if lower<0 else -1)>=-.001
            previous=radius
        if stage==3:
            first,last=sorted([frames[t]['PitDoor',16+bank*12][0] for t in (times[0],times[-1])])
            assert abs(first-2551.4)<.01 and abs(last-4165.4)<.01
    print(stage,adjacent,lower,upper,'both stacks clear')

for level,neighbour in ((3,4),(4,3)):
    check(level,neighbour,-1.,-.0001)
    check(level,neighbour,0.,1.)
