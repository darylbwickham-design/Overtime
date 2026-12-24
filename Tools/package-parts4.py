"""Assemble the two Steam Windows builds locally from verified dev.3 baselines."""
import csv, hashlib, json, sys, shutil, copy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
hd = '--hd' in sys.argv
flavour = 'HD' if hd else 'SMM'
out = root / 'output/Overtime-Dev'
work = root / 'tmp/OTFinish4' / ('HD/OTProfiles' if hd else 'OTProfiles')
base = out / 'SMM-8.0.0-dev.3' / ('Highwater.zip' if hd else 'Upload/Highwater.zip')
version = '8.0.0-dev.4'
target = out / (flavour+'-'+version)
target.mkdir(exist_ok=True)
dll = 'FactoryGameSteam-Highwater-Win64-Shipping.dll'
prefix = 'HighwaterProfilesFactoryGame-Windows'
new = {
    'Windows/Highwater.uplugin': mod / 'Highwater.uplugin',
    'Windows/Binaries/Win64/'+dll: root / 'tmp/FL3121/Mods/Highwater/Binaries/Win64' / dll
}
for ext in ('.pak','.utoc','.ucas'):
    new['Windows/Content/Paks/Windows/'+prefix+ext] = work / 'package' / (prefix+ext)

def digest(file):
    h=hashlib.sha256()
    with file.open('rb') as f:
        for block in iter(lambda:f.read(4194304),b''):
            h.update(block)
    return h.hexdigest()

def verify_parts():
    items = json.loads((mod/'Design/parts-dev4.json').read_text(encoding='utf-8'))
    assert len(items)==522
    names = {i['k'] for i in items}
    assert len(names)==522
    source = (mod/'Source/Highwater/Private/WorksCatalog.cpp').read_text(encoding='utf-8')
    source += (mod/'Source/Highwater/Private/Works.cpp').read_text(encoding='utf-8')
    assert all('"'+tag+'"' in source for tag in names)
    size=512 if hd else 256
    hashes=set()
    for tag in names:
        icon = (work/'Raw'/('I_'+tag+'.png')).read_bytes()
        assert icon[16:24] == size.to_bytes(4,'big')*2
        hashes.add(hashlib.sha256(icon).digest())
    assert len(hashes)==522
    for key in ['finish','normal','surface']:
        with (work/'Raw'/('T_V3'+key+'.png')).open('rb') as f:
            assert f.read(24)[16:24] == (size*8).to_bytes(4,'big')*2
    if '--check' in sys.argv:
        return
    with (work/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
        files={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
    expected={prefix+tag+'.uasset' for tag in names for prefix in ('SM_','I_')}
    expected.update({'M_V3Stock.uasset','T_V3finish.uasset','T_V3normal.uasset','T_V3surface.uasset'})
    assert expected.issubset(files),sorted(expected-files)[:6]
    for name in expected:
        stem=Path(name).stem
        if stem.startswith('M_'):continue
        src=work/'Raw'/(stem+('.json' if stem.startswith('SM_') else '.png'))
        asset=work/'Mods/Highwater/Content/Works'/name
        assert asset.stat().st_mtime_ns>=src.stat().st_mtime_ns,name

verify_parts()
if '--check' in sys.argv:
    print(flavour,'522 distinct icons and all bindings verified')
    sys.exit()
assert digest(base)==('ca46ac3f8fe79e9a6a0933e9f98c1f58b360b472a69893514474634358993bcc' if hd else '7a12c0c4d24ef38546dd6f2236b173fcbdbef72a4d392976780d1ebe07c13c88')
tmp = target/'Highwater.partial'
dest = target/'Highwater.zip'
# Preserve compressed bytes of the unchanged machine and environment packs.
# This avoids a second lossy texture pass and unnecessary CPU work on stream.
with ZipFile(base) as old, ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=5) as result:
    entries=sorted(old.infolist(),key=lambda i:i.header_offset)
    assert len(set(old.namelist()))==len(entries)==38 and new.keys()<=set(old.namelist())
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
(target/'CHANGELOG.md').write_text(
    'Early test build. Some recipe paths may still be broken.\n\n'
    'Reworked the inventory icons and conveyor materials for 522 parts. '
    'Raw ores now have distinct mineral shapes and crushed ores break down into smaller fragments. '
    'Reworked the bands on bundled ingots and copper rods. Ground Chalk now comes in a folded paper sack.\n\n'
    'When a recipe is selected on an Overtime machine with several outlets, the output guide shows which belt or pipe carries each product. Read left and right while facing the outlets.\n\n'
    + ('HD edition with 512 px icons and 4K part materials.' if hd else 'Compact edition with 256 px icons and 2K part materials.')
    +' This update leaves recipes and progression unchanged.\n',encoding='utf-8')
print(dest,sha)
