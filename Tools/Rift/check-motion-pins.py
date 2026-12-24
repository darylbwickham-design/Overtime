"""Sample every real MoveSite transition and report joint separation in cm.

Run with Python. This tests linkage continuity, not rendered triangle contacts.
"""
from collections import defaultdict
from math import dist, hypot
from pathlib import Path
import struct
import runpy
import subprocess

adapter=runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe=adapter['build']()
ids=[]

for name in ('RiftParts.inl','RiftSkin.inl'):
    for line in (adapter['private']/name).read_text().splitlines():
        if line.startswith('{'):
            level,kind,index,*_=line[1:].split(', ')
            ids.append((int(level),kind.split('::')[1],int(index)))

def frames(stage,adjacent,ts):
    data=subprocess.check_output([exe,str(stage),str(adjacent),'--binary',*map(str,ts)])
    out=defaultdict(lambda:defaultdict(list))
    for fields in struct.iter_unpack('=14d',data):
        _,kind,index=ids[int(fields[1])]
        pose=fields[3:]
        if kind not in ('Pile','TowerJack','Jack','Mirror') and fields[2]:
            assert pose[7:10]==(1.,1.,1.), (stage,adjacent,fields[0],kind,index,'nonrigid',pose[7:10])
        out[fields[0]][kind,index].append(pose)
    assert set(out)==set(ts)
    return out

def shift(a,x,y,z):
    i,j,k,w=a[3:7]
    x*=a[7];y*=a[8];z*=a[9]
    u,v,t=2*(j*z-k*y),2*(k*x-i*z),2*(i*y-j*x)
    return (a[0]+x+w*u+j*t-k*v,a[1]+y+w*v+k*u-i*t,a[2]+z+w*t+i*v-j*u)

peak=0.
for stage in range(9):
    errs=defaultdict(float)
    def track(label,a,b):
        errs[label]=max(errs[label],dist(a[:3],b[:3]))
    for adjacent in {max(0,stage-1),stage,min(8,stage+1)}:
        for t,rows in frames(stage,adjacent,[i/32 for i in range(-32,33)]).items():
            def at(kind,i=0):
                return rows[kind,i][0]
            if stage:
                body=at('Breech')
                assert body[-1]==-44
                if min(stage,adjacent)>=1:
                    assert abs(body[2]-63)<.001 and body[7:10]==(1,1,1), (stage,t,body)
                for level in range(2,min(5,stage,adjacent)+1):
                    for key in [('Race',level),('Race',level+10),('Spine',level),('JackBody',level)]:
                        assert at(*key)[7:10]==(1,1,1), (stage,t,key,'installed module shrank')
                if stage>=6 and adjacent>=6:
                    for course in range({6:2,7:4,8:7}[min(stage,adjacent)]):
                        assert at('Barrel',course)[7:10]==(1,1,1), (stage,t,course,'tower shrank')
            for j in range(16):
                track('slat',at('Slat',j),at('Apron',j))
            track('hoist',shift(at('MastFoot'),0,0,212),at('Derrick'))
            track('pedestal',at('MastFoot'),(-618.,1082.,10.))
            if stage>=4:
                n=stage-4
                heights=(0.,640.,1700.,2820.,5400.,8500.)
                radii=(2038.,2038.,2168.,2525.,2937.,3128.)
                for bank in (0,1):
                    wall=at('Footing',n*2+bank)
                    track('concrete seat',shift(wall,radii[n+1]-radii[n],0,heights[n+1]-heights[n]),at('Crown',bank))
                    if n and wall[2]<heights[n]-120.:
                        assert wall[-1]>=heights[n]-1., (stage,bank,t,'pier visible below the bearing')
            for kind,idx in rows:
                if kind=='Scute':
                    core=idx%10000
                    course=(core//10-120)//8
                    width=(0,0,54.3,71.,94.8,126.)[core%10]-2.3*course
                    side=1 if idx>=10000 else -1
                    track('cover pin',shift(at('Spine',core),10.3,side*width*.428,0.),at(kind,idx))
                if kind=='Hatch' and idx>=10:
                    side=1 if idx>=20 else -1
                    track('door hinge',shift(at('Hatch',idx%10),24.4,98.4*side,0.),at(kind,idx))
            for level in range(2,min(5,stage)+1):
                count=8 if level==5 else 4 if level==4 else 2
                length=([0,0,200,300,600,1800][level]-50.)*1.004/count
                for bank in range(8):
                    key=100*level+10*bank
                    track('knee root', at('Knee',key), at('Spine',level+bank*10))
                    track('knee cap',shift(at('Knee',key+count-1),0,0,length),at('Spine',level+(bank+8)*10))
                    for k in range(count-1):
                        link=at('Knee',key+k)
                        track('elbow pin',shift(link,0,0,length),at('Knee',key+k+1))
                # Check the previous top even while the new stage is unfolding.
                if level<min(stage,adjacent):
                    z=at('Race',level)[2]
                    assert abs(z-[0,0,700,1000,1600,3400][level])<.01
            for lane in range(4):
                sleeve=at('Brace',3*lane+2)
                track('clevis',at('Socket',lane),at('Yoke',lane))
                for j in range(2):
                    stroke=dist(at('Brace',3*lane+j)[:3],at('Brace',3*lane+j+1)[:3])
                    assert stroke <= 609., (stage,adjacent,t,'sleeve pulled out',stroke)
                track('piston pin',shift(sleeve,0,0,904.5),at('Socket',lane))
                track('trunnion',shift(at('Crown',lane//2),0,321.9*(1 if lane%2 else -1),185.3),at('Brace',lane*3))
                track('stay',shift(at('Saddle',lane),0,0,170),at('Stay',lane*10))
                track('base',shift(at('Toe',lane),0,0,25),shift(at('Pile',lane),0,0,-100))
                if stage>=6:
                    jaw=at('Hanger',lane)
                    track('stay hinge',shift(jaw,-185,0,0),at('Hanger',lane+4))
                    if min(stage,adjacent)>=6 or t==1:
                        track('stay eye',shift(at('Stay',lane*10+9),0,0,950),jaw)
                        for index in (8,12):
                            track('stay lock',at('Hanger',lane+index),jaw)
            if stage>=6:
                pad=at('TowerPad')
                jack=at('TowerJack')
                mast=at('Gantry')
                track('shoe',shift(pad,0,0,58),shift(jack,0,0,-100))
                track('mast',mast,(jack[0],jack[1],mast[2]))
                if t==1:
                    track('ground',pad,(pad[0],pad[1],-70))
                    track('jack',jack,(mast[0],mast[1],mast[2]+45))
                for n in range((2,4,7)[stage-6]):
                    h=(3100,3100,3150,3150,3200,3200,3300)[n]
                    arm=([1030.4,920.,1009.2,1148.4,1174.5,1305.,1624.][n]*1.09-356)/6+1.4
                    if t==1:
                        # The service head has a 16 cm flange beyond the
                        # last 350 cm slide, landing inside the third lug.
                        track('bridge',shift(at('Bridge',n*4+3),366.,0.,0.),at('Rotor',n+24))
                    for sector in range(16):
                        root=n+8*sector
                        track('drive',shift(at('Barrel',root),0,0,65),at('Flange',6*root))
                        for k in range(6):
                            link=6*root+k
                            tip=at('Flange',link+1) if k<5 else at('Rotor',root)
                            track('pantograph',shift(at('Flange',link),arm,0,0),tip)
                        if sector%2:
                            track('shoe pin',shift(at('Rotor',root),0,0,390),at('Shroud',32*n+4*(sector//2)))
                    length=(h-800.)/4
                    for k in range(8):
                        for j in range(3):
                            idx=n*32+4*k+j
                            track('shell',shift(at('Shroud',idx),0,0,length),at('Shroud',idx+1))
                if t==1:
                    # Check landing of every claw on the proper sector of
                    # this barrel. In shoe space the keeper face must lie
                    # on its 223 cm backing plate, within the angular seat.
                    for lane,sector in enumerate((10,11,5,6)):
                        hinge=at('Yoke',lane)
                        keeper=at('Rotor',384+stage-6+8*sector)
                        face=shift(keeper,27.8 if sector%2 else 43.8,0.,0.)
                        axis=shift(hinge,1.,0.,0.)
                        depth=sum((a-b)*(b-c) for a,b,c in zip(axis,hinge,face))
                        assert 195.<depth<236. and 0.<=dist(hinge[:3],face)**2-depth**2<145.**2, (stage,lane,'receiver not seated',depth,hinge[:3],face)
            if stage>=7:
                for idx in range(12):
                    knuckle=at('Knuckle',idx)
                    first=at('Gimbal',idx*10+1)
                    last=at('Gimbal',idx*10+2)
                    for left,right in ((knuckle,first),(first,last)):
                        stroke=dist(left[:3],right[:3])
                        assert stroke <= (510.91,596.82,502.95)[idx%3]+.01, (stage,idx,'jaw slide',stroke)
                        track('slide',shift(left,0,0,stroke),right)
                    if idx%3<2:
                        track('jaw',shift(last,0,0,(803.,937.)[idx%3]),at('Knuckle',idx+1))
    print(stage,' '.join('%s=%.3f'%pair for pair in errs.items()))
    peak=max(peak,max(errs.values()))
if peak>.2:
    raise SystemExit('Exceeded the 2 mm pivot tolerance')
