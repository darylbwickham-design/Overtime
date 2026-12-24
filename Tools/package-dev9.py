"""Assemble the two Steam Windows builds locally from verified dev.8 baselines."""
import csv, hashlib, json, os, sys, shutil, copy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
hd = '--hd' in sys.argv
flavour = 'HD' if hd else 'SMM'
out = root / 'output/Overtime-Dev'
base = out / (flavour+'-8.0.0-dev.8') / 'Highwater.zip'
version = '8.0.0-dev.9'
target = out / (flavour+'-'+version)
target.mkdir(exist_ok=True)
dll = 'FactoryGameSteam-Highwater-Win64-Shipping.dll'
new = {
    'Windows/Highwater.uplugin': mod / 'Highwater.uplugin',
    'Windows/Binaries/Win64/'+dll: root / 'tmp/FL3121/Mods/Highwater/Binaries/Win64' / dll,
}
def digest(file):
    h=hashlib.sha256()
    with file.open('rb') as f:
        for block in iter(lambda:f.read(4194304),b''):
            h.update(block)
    return h.hexdigest()


assert digest(base)==('36e03954bb3b857b4f5be713735f0a227f61768e4388355e0cfd2f2e595e643e' if hd else '9c2073e1320ede562f2db31814e4a4e8a6e53bd701623941866b753514a0aa73')
binary=new['Windows/Binaries/Win64/'+dll].read_bytes()
assert 'Eight portable drives'.encode('utf-16le') in binary
work=root/'tmp/OTWorkshop6/OTProfiles'
def listing(path):
    with path.open(encoding='utf-8-sig',newline='') as f:
        return {Path(r['Filename']).stem for r in csv.DictReader(f,skipinitialspace=True) if r['Filename'].endswith('.uasset')}
def include(folder,group,exts):
    for ext in exts:
        pack=folder/('Highwater'+group+'FactoryGame-Windows.'+ext)
        assert pack.stat().st_size>0
        new['Windows/Content/Paks/Windows/'+pack.name]=pack
audit=json.loads((mod/'Design/cross-check.json').read_text())
assert audit['success'] and len(audit['controls']['workshopTutorial'])==6
grid=json.loads((work/'grid9.json').read_text())
required={'SM_'+b['key'] for b in grid}
assert len(required)==80 and required<=listing(work/'Field.csv')
assert required.isdisjoint(listing(work/'early-district/assets.csv'))
assert required.isdisjoint(listing(root/'tmp/Base9/base.csv'))
assert all(b['key'].encode('utf-16le') in binary for b in grid if b['key'].startswith('Grid9_'))
include(work/'package','Workshop',['pak','utoc','ucas'])
include(work/'early-district','District',['utoc','ucas'])
if not hd:
    include(root/'tmp/Base9/compact/Windows/Content/Paks/Windows','',['utoc','ucas'])
tmp = target/'Highwater.partial'
dest = target/'Highwater.zip'
# Preserve compressed bytes of the unchanged machine and environment packs.
# This avoids a second lossy texture pass and unnecessary CPU work on stream.
with ZipFile(base) as old, ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=5) as result:
    entries=sorted(old.infolist(),key=lambda i:i.header_offset)
    assert len(set(old.namelist()))==len(entries)==41 and new.keys()<=set(old.namelist())
    for index,entry in enumerate(entries):
        if entry.filename in new:
            result.write(new[entry.filename],entry.filename)
            continue
        assert not entry.flag_bits
        end=entries[index+1].header_offset if index+1<len(entries) else old.start_dir
        old.fp.seek(entry.header_offset)
        e=copy.copy(entry)
        e.header_offset=result.fp.tell()
        remaining=end-entry.header_offset
        while remaining:
            data=old.fp.read(min(4194304,remaining))
            if not data:raise IOError('Truncated base ZIP')
            result.fp.write(data)
            remaining-=len(data)
        result.filelist.append(e)
        result.NameToInfo[e.filename]=e
        result.start_dir=result.fp.tell()
    names=set(old.namelist())
with ZipFile(tmp) as check:
    assert set(check.namelist())==names and check.testzip() is None
    desc=json.loads(check.read('Windows/Highwater.uplugin').decode('utf-8-sig'))
    assert desc['VersionName']==desc['SemVersion']==version and desc['FriendlyName']=='Overtime'
    assert desc['GameVersion']=='>=588266 <588267'
    assert all(check.getinfo(k).file_size==f.stat().st_size for k,f in new.items())
size=tmp.stat().st_size
print(flavour, size,'bytes',flush=True)
if not hd:assert size<1000000000
sha=digest(tmp)
tmp.replace(dest)
(target/'SHA256.txt').write_text(sha+'  Highwater.zip\n')

shutil.copyfile(mod/'Design/dev9-notes.md',target/'CHANGELOG.md')
print(dest,sha)
