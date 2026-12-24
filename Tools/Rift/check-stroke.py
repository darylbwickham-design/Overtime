"""Measure relative piston travel from the compiled MoveSite poses in cm."""
from collections import defaultdict
from math import dist, hypot
from pathlib import Path
import runpy
import subprocess

adapter = runpy.run_path(str(Path(__file__).with_name('check-motion.py')))
exe = adapter['build']()
ids = []
for name in ('RiftParts.inl', 'RiftSkin.inl'):
    for line in (adapter['private'] / name).read_text().splitlines():
        if line.startswith('{'):
            level, kind, index, *_ = line[1:].split(', ')
            ids.append((kind.split('::')[1], int(index)))

def check(stage, previous):
    # Include sleeve handoffs between ticks. Track each actual cylinder
    # relative to its parent, independent of pitch and carriage motion.
    samples = 200
    times = [str(i/samples) for i in range(samples+1)]
    raw = subprocess.check_output([exe, str(stage), str(max(0, stage-1)), "--stroke", *times], text=True)
    frames = defaultdict(dict)
    for line in raw.splitlines():
        f = line.split()
        key = ids[int(f[3])]
        if key[0] in ('Brace', 'Stay', 'Crown', 'Seat', 'TopPlate'):
            if key[0]=='Seat' and stage==5 and not int(f[4]):
                # The shoe cassette is under the receiver until commissioning.
                continue
            assert int(f[4]), (stage, key, 'hidden', f[2])
            frames[float(f[2])][key] = tuple(map(float, f[5:8]))
    assert len(frames) == samples+1
    if previous:
        # Mesh names change when a taller bank replaces a shorter one.
        # Compare physical pins by role even across those mesh changes.
        for key, point in previous.items():
            if key[0] in ('Brace', 'Crown', 'Stay'):
                gap = dist(point, frames[0.0][key])
                assert gap < .05, (stage, key, 'jump between stages', gap)
    for kind, count, first in [('Brace', 3, 4), ('Stay', 10, 6)]:
        traces = [[] for _ in range(count-1)]
        for t, pose in frames.items():
            for j in range(1, count):
                lengths = [dist(pose[kind, k+j], pose[kind, k+j-1]) for k in range(0, 4*count, count)]
                assert max(lengths)-min(lengths) < .02, (stage, kind, j, t, lengths)
                traces[j-1].append(lengths[0])
            if kind == 'Stay':
                for lane in range(4):
                    base = pose[kind, lane*10]
                    assert abs(hypot(*base[:2])-3900)<.02 and abs(base[2]-485)<.01, (stage,t,lane,'pivot moved')
                    pin_span = hypot(hypot(*base[:2])-1420, 5633.8)
                    actual = dist(base, pose[kind, lane*10+9])+950
                    if stage<6:assert abs(actual-1022)<.01, (stage,t,lane,'stay not parked')
                    if stage>6 or stage==6 and t>=.946:
                        assert abs(actual-pin_span) < .05, (stage, t, lane, actual, pin_span)
        last = -1
        for j, trace in enumerate(traces):
            changes = [i for i, (a,b) in enumerate(zip(trace, trace[1:])) if abs(a-b) > .0001]
            if stage < first or kind=='Stay' and stage>first:
                assert not changes, (stage, kind, j, 'moved while parked')
            else:
                assert changes and changes[0] >= last, (stage, kind, j, 'out of order')
                last = changes[-1]
    for key in [('Crown',0)] + ([('Seat',0)] if stage >= 6 else []) + ([('TopPlate',0)] if stage else []):
        heights = [p[key][2] for p in frames.values()]
        assert all(a <= b+.01 for a,b in zip(heights, heights[1:])), (stage,key,'dropped')
    print('stage', stage, 'passed', len(frames), 'poses')
    return frames[1.0]

last_pose = None
for stage in range(9):
    last_pose = check(stage, last_pose)
