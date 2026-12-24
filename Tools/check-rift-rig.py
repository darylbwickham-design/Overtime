"""Verify the exported Outpost pivots and telescopic runs in Unreal centimetres."""
from collections import defaultdict
from math import dist, hypot
from pathlib import Path
import re
from Rift.rift_mesh_check import mesh, same_mesh

private = Path(__file__).resolve().parents[1] / 'Source/Highwater/Private'
rows = defaultdict(dict)
for name in ('RiftParts.inl', 'RiftSkin.inl'):
    for line in (private / name).read_text().splitlines():
        if not line.startswith('{'):
            continue
        stage, kind, index, asset, *data = line.strip('{}, ').split(', ')
        rows[int(stage), kind.split('::')[1]][int(index)] = (asset, list(map(float, data)))

def values(stage, kind, index):
    return rows[stage, kind][index][1]

def axis(q):
    x, y, z, w = q[3:7]
    norm = x*x + y*y + z*z + w*w
    return (2*(x*z + w*y)/norm, 2*(y*z - w*x)/norm, 1 - 2*(x*x + y*y)/norm)

source = (private / 'Station.cpp').read_text()
def dimensions(key):
    values = re.search(rf'constexpr double {key}\[\]=\{{(.*?)\}}', source)
    return list(map(float, values[1].split(',')))

heights, radii = dimensions('Height'), dimensions('Reach')
peak = 0
for stage in range(9):
    level = max(0, stage-3)
    for kind, count in [('Deck',1), ('Well',1), ('Apron',32), ('PitDoor',42), ('Bay',12),
                        ('Footing',2*level), ('Crown',2 if level else 0), ('Brace',12 if level else 0)]:
        assert set(rows[stage,kind]) == set(range(count)), (stage,kind)
    for kind in ('Deck', 'Well', 'Bay', 'PitDoor', 'Apron', 'Jack', 'Shoe', 'Slat'):
        assert rows[stage,kind] == rows[0,kind], (stage,kind)
    assert len(rows[stage,'Jack'])>=59 and rows[stage,'Jack'].keys()==rows[stage,'Shoe'].keys()
    for i in rows[stage,'Jack']:
        assert values(stage,'Jack',i)[:2] == values(stage,'Shoe',i)[:2]
    for i in range(16):
        assert values(stage,'Slat',i)[3:7] == values(stage,'Apron',i)[3:7]
    assert all(p[0] < -2300 for _,p in rows[stage,'Bay'].values())
    for i in range(2*level):
        p = values(stage, 'Footing', i)
        n = i//2
        assert abs(hypot(*p[:2])-radii[n]) < .01 and p[2] == heights[n]
        assert p[10] == heights[n+1]-heights[n]
        if n+1 < level:
            assert rows[stage,'Footing'][i] == rows[stage-1,'Footing'][i]
    for lane in range(4 if level else 0):
        bed = values(stage,'Crown',lane//2)
        assert abs(hypot(*bed[:2])-radii[level]) < .01 and bed[2] == heights[level]
        origin = values(stage,'Brace',lane*3)
        assert abs(dist(origin[:2],bed[:2])-321.9) < .01 and abs(origin[2]-bed[2]-185.3) < .01
        for j in range(3):
            p = values(stage,'Brace',lane*3+j)
            # The runtime unwinds the authored centres by the stroke of each
            # sleeve. All three sections must resolve to the same pivot.
            pivot = [v-j*p[10]*u for v,u in zip(p,axis(p))]
            error = dist(pivot,origin[:3])
            peak = max(peak,error)
            assert error < .05, (stage,lane,j,error)
            assert p[3:] == origin[3:]
        distance = 904.5+2*origin[10]
        assert abs(distance-[0,1606.,1644.,1297.27,1991.25,2060.77][level]) < .05
        assert 748.-origin[10] > 139., (stage,'insufficient slide capture')
        for kind,idx in (('Brace',lane*3),('Brace',lane*3+1),('Brace',lane*3+2),('Socket',lane),('Yoke',lane),('Crown',lane//2)):
            def asset_file(s):
                name=rows[s,kind][idx][0].split('"')[1]
                folder='OTDetails/OTRift' if kind in ('Brace','Crown') else 'OTRift'
                return private.parents[4]/'tmp'/folder/'Raw'/(name+'.json')
            assert same_mesh(asset_file(stage),asset_file(4)), (stage,kind,idx,'mesh changed at the tier boundary')
    print(f'{stage}  {sum(len(v) for (s,_),v in rows.items() if s==stage)} sections, {level} tower courses')
print(f'Largest sleeve alignment error {peak*10:.3f} mm')

# In each wing's radial frame, every new pier must land entirely on
# the bearing plate below it. Check both banks using the exported vertices.
for bank in range(2):
    seat = (1500., 4090., 850.)
    for n in range(5):
        name = rows[8,'Footing'][2*n+bank][0].split('"')[1]
        verts = mesh(private.parents[4]/'tmp/OTDetails/OTRift/Raw'/(name+'.json'))['v']
        def limits(vertices):
            return (min(r for r,_,_ in vertices)+radii[n],
                    max(r for r,_,_ in vertices)+radii[n],
                    max(abs(w) for _,w,_ in vertices))
        foot = limits([v for v in verts if v[2] <= 10])
        assert seat[0]<=foot[0] and foot[1]<=seat[1] and foot[2]<=seat[2], (bank,n,foot,seat)
        if n==0:
            assert foot[1]-foot[0]>2450 and foot[2]>800, (bank,'shortened pier',foot)
        seat = limits([v for v in verts if v[2]>=heights[n+1]-heights[n]-10])
        assert seat[0]<radii[n+1]-428 and seat[1]>radii[n+1]+428 and seat[2]>708, (bank,n,seat)

# Horizontal clearance, retained courses and forward kinematics (cm).
from math import sin, cos, atan2
def ease(t,a,b):
    x=max(0,min(1,(t-a)/(b-a)))
    return x**3*(x*(6*x-15)+10)

for stage in range(9):
    for j in range(12):
        x,y,z=values(stage,'Bay',j)[:3]
        assert dist((x,y),(-2642.7-544.8*(j//6),1480-592*(j%6)))<.1
        assert abs(x+3379)>200 or abs(y+592)>250
    for i in range(16):
        a=values(stage,'Apron',i)
        b=values(stage,'Slat',i)
        assert a[:7]==b[:7]
    for k in range(201):
        t=k/200
        r=[0,0,0,56,112,290,392,392,392][stage]
        shift=r+54*(1-ease(t,.69,.96))
        assert 932+shift<1557
        assert 419+shift>[0,186,244,308,345,550,720,720,720][stage]
    for kind in ('Toe','Pile','Stay','Saddle'):
        assert rows[stage,kind]==rows[0,kind],(kind,stage,'fixed support moved')
    for lane in range(4):
        base=values(stage,'Toe',lane)[:2]
        assert abs(hypot(*base)-3900)<.01
        assert values(stage,'Pile',lane)[:2]==base==values(stage,'Saddle',lane)[:2]
        for i in range(10):
            assert values(stage,'Stay',lane*10+i)[:3]==base+[485]
    if stage<6:continue
    courses=[2,4,7][stage-6]
    assert set(range(courses*32)).issubset(rows[stage,'Shroud'])
    for n in range(courses):
        for j in range(8):
            chain=[values(stage,'Shroud',n*32+j*4+i) for i in range(4)]
            pitch=([3100,3100,3150,3150,3200,3200,3300][n]-800)/4
            for a,b in zip(chain,chain[1:]):
                assert a[:2]==b[:2] and abs(b[2]-a[2]-pitch)<.1,(stage,n,j,'armour spacing')
            if stage>6 and n<[2,4][stage-7]:
                for i in range(4):
                    idx=n*32+j*4+i
                    assert rows[stage,'Shroud'][idx]==rows[stage-1,'Shroud'][idx]
    for lane in range(4):
        r=hypot(*values(stage,'Toe',lane)[:2])
        tip=values(stage,'Hanger',lane)[:3]
        assert abs(hypot(*tip[:2])-1420)<.1 and abs(tip[2]-6118.8)<.01
        stroke=(dist(values(stage,'Stay',lane*10)[:3],tip)-950)/9
        assert 796-stroke-116.7>100, (lane,'insufficient retention in outer barrel',stroke)
print('Workshop, shutter, jacket pin and outrigger checks passed')
