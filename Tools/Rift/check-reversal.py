"""Compare every rigid transform on a returning stroke with its forward pose."""
from pathlib import Path
import runpy
import struct
import subprocess

exe = runpy.run_path(str(Path(__file__).with_name("check-motion.py")))["build"]()
def frames(level, times):
    data = subprocess.check_output([exe, str(level), str(level-1), "--binary", *map(str,times)])
    return struct.iter_unpack("=14d", data)

for level in range(1,9):
    # The preview uses a slower, eased return. Invert its time mapping by
    # sampling the forward sequence at the same mechanical fraction.
    reverse = [(j-32)/32 for j in range(32)]
    forward = [1-x**3*(10-15*x+6*x*x) for x in (1+t for t in reverse)]
    count = 0
    for a,b in zip(frames(level,forward),frames(level,reverse),strict=True):
        assert a[1:3]==b[1:3], (level,a[:3],b[:3])
        if a[2]:
            assert max(abs(x-y) for x,y in zip(a[3:13],b[3:13]))<.002, (level,a,b)
            count+=1
    print(f"Stage {level}: {count} visible returns matched")
