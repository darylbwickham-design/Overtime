"""Sample the current Station.cpp movement without a running game.

Example: check-motion.py 7 6 0 .25 .5 .75 1 -o tmp/RiftQC/test.txt
Negative fractions are the outgoing fold from stage to adjacent (-1 to 0).
Positive fractions are the incoming deployment from adjacent to stage.
Output: stage adjacent fraction zeroBasedRow visible x y z qx qy qz qw sx sy sz clipZ.
Use the concatenated RiftParts + RiftSkin row order. Centimetres, flat terrain,
39 cm sphere radius. The final column is the shader's lower cut plane, not CPU culling.
"""
import argparse
from contextlib import nullcontext
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

here = Path(__file__).resolve().parent
private = here.parents[1] / 'Source/Highwater/Private'
work = here.parents[3] / 'tmp/RiftQC'

def build():
    work.mkdir(parents=True, exist_ok=True)
    cpp = here / 'check-motion.cpp'
    src = (private / 'Station.cpp').read_text()
    duration = re.search(r'static double RiftSeconds\([^{}]*\)\s*\{[^{}]*\}', (private / 'Works.h').read_text())[0]
    start = src.index('void UHighwaterWorld::MoveSite(')
    code = src[src.index('namespace HWInduction'):src.index('static UStaticMeshComponent* Add(')]+'}\n'
    code += src[start:src.index('\n}', start)+2]+'\n'
    key = hashlib.sha256(cpp.read_bytes()+duration.encode()+code.encode())
    for name in re.findall(r'#include\s+"([^"]+)"', code):
        key.update((private / name).read_bytes())
    tag = 'motion-'+key.hexdigest()[:12]
    exe = work / (tag+'.exe')
    if exe.is_file():
        return exe
    staging = tag+'-'+str(os.getpid())
    folder = work / staging
    folder.mkdir(exist_ok=True)
    (folder / 'duration.inc').write_text(duration+'\n')
    (folder / 'motion.inc').write_text(code)
    args = [str(cpp),'-I'+str(folder),'-I'+str(private)]
    if sys.platform=='win32':
        vcdirs = Path('C:/Program Files/Microsoft Visual Studio')
        vc = sorted(vcdirs.glob('*/*/VC/Auxiliary/Build/vcvars64.bat'))[-1]
        cmd = 'call "'+str(vc)+'" >nul && cl /nologo /std:c++17 /utf-8 /EHsc /O2 /Fo:'+staging+'\\motion.obj /Fe:'+staging+'\\motion.exe '+subprocess.list2cmdline(args)
        (folder/'compile.cmd').write_text('@echo off\n'+cmd+'\n')
        subprocess.run(['cmd.exe','/d','/c',staging+'\\compile.cmd'],cwd=work,check=True,stdout=sys.stderr)
        try:
            (folder/'motion.exe').rename(exe)
        except FileExistsError: # another proof viewer built this same digest first
            pass
    else:
        subprocess.run([shutil.which('c++'),'-std=c++17','-O2',*args,'-o',exe],cwd=work,check=True)
    return exe

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('stage',type=int,choices=range(9))
    p.add_argument('adjacent',type=int,choices=range(9))
    p.add_argument('fractions',nargs='+',type=float)
    p.add_argument('-o','--output',type=Path)
    args=p.parse_args()
    exe=build()
    with (args.output.open('wb') if args.output else nullcontext(sys.stdout.buffer)) as stream:
        subprocess.run([exe,str(args.stage),str(args.adjacent),*map(str,args.fractions)],stdout=stream,check=True)
