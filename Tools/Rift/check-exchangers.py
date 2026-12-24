"""Confirm continuous coverage of the eight sliding exchanger leaves on each carrier."""
from math import cos, hypot, pi, sin, tan
from pathlib import Path
import runpy
import struct
import subprocess
from rift_mesh_check import mesh

motion = runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe = motion['build']()
raw = motion['work'].parent/'OTDetails'/'OTRift'/'Raw'
rows = {}
table = []
for filename in ('RiftParts.inl','RiftSkin.inl'):
    table.extend((motion['private']/filename).read_text().splitlines())
for num, line in enumerate(table):
    if not line.startswith('{') or '::Plenum' not in line:
        continue
    stage, _, code, token, *_ = line[1:].split(', ')
    layer, bay = divmod(int(code), 128)
    if not layer or bay//8 % 2:
        continue
    verts = mesh(raw/(token.split('"')[1]+'.json'))['v']
    # Continuous face width. Exclude the shorter captures at the two stops.
    span = max(abs(y) for x,y,z in verts if abs(z+38)<.001)
    packed = max(hypot(x+243,y) for x,y,z in verts)
    assert packed < 320, (num,packed)
    rows[num] = (bay, layer, span, min(x for x,y,z in verts))

for stage, count in [(6,2),(7,4),(8,7)]:
    overlap = clearance = 1e6
    frames = {}
    for start in range(0,201,20):
        steps = [str(i/200) for i in range(start,min(201,start+20))]
        data = subprocess.check_output([exe, str(stage), str(stage-1),'--binary',*steps])
        for t, row, visible, x, y, z, *_ in struct.iter_unpack('=14d',data):
            if row not in rows:
                continue
            bay, layer, span, back = rows[row]
            a = (bay//8)*pi/8
            r = x*cos(a) + y*sin(a)
            lateral = y*cos(a) - x*sin(a)
            clearance = min(clearance,(r+back)*tan(pi/16)-abs(lateral)-span)
            faces = frames.setdefault((t,bay), {})
            faces[layer] = (lateral-span,lateral+span)
    assert len(frames)==201*count*8
    for key, leaves in frames.items():
        assert len(leaves)==8
        # The centre is the fixed 76.8 cm coolant return.
        spans = [leaves[k] for k in [7,5,3,1]]+[(-38.4,38.4)]+[leaves[k] for k in [2,4,6,8]]
        overlap = min(overlap,min(a[1]-b[0] for a,b in zip(spans,spans[1:])))
    assert overlap>4 and clearance>1, (stage,overlap,clearance)
    print(f'Rift {stage}: {len(frames)} bay poses, min overlap {overlap:.2f} cm, sector margin {clearance:.2f} cm')
