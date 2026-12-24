"""Assemble the two Steam Windows builds locally from verified dev.3 baselines."""
import csv, hashlib, json, sys, shutil, copy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
hd = '--hd' in sys.argv
flavour = 'HD' if hd else 'SMM'
out = root / 'output/Overtime-Dev'
work = root / 'tmp/OTFinish5' / ('HD/OTProfiles' if hd else 'OTProfiles')
base = out / 'SMM-8.0.0-dev.3' / ('Highwater.zip' if hd else 'Upload/Highwater.zip')
version = '8.0.0-dev.5'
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

    district='HighwaterDistrictFactoryGame-Windows'+ext
    new['Windows/Content/Paks/Windows/'+district]=root/'tmp/OTFinish5/OTDistrictMerged/package'/district

def digest(file):
    h=hashlib.sha256()
    with file.open('rb') as f:
        for block in iter(lambda:f.read(4194304),b''):
            h.update(block)
    return h.hexdigest()

def verify_parts():
    items = json.loads((mod/'Design/parts-dev5.json').read_text(encoding='utf-8'))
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
    # Protected art must match the approved dev.4 source at each resolution.
    previous=root/'tmp/OTFinish4'/('HD/OTProfiles' if hd else 'OTProfiles')/'Raw'
    for i in items:
        if i['mineral'] or 'crushed' in i['title'].lower() or i['k'].endswith('_LimeMeal'):
            for asset in ['I_'+i['k']+'.png','SM_'+i['k']+'.json']:
                assert digest(work/'Raw'/asset)==digest(previous/asset),asset
    if '--check' in sys.argv:
        return
    with (work/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
        files={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
    expected={prefix+tag+'.uasset' for tag in names for prefix in ('SM_','I_')}
    expected.update({'M_V3Stock.uasset','T_V3finish.uasset','T_V3normal.uasset','T_V3surface.uasset'})
    expected.update({'M_Port5Dark.uasset','M_Port5Lamp.uasset'})
    expected.update('SM_Port5'+k+'.uasset' for k in ('BeltIn','BeltOut','PipeIn','PipeOut','Collar','Lining'))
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
district_work=root/'tmp/OTFinish5/OTDistrictMerged'
scanned=json.loads((district_work.parent/'copied-faces.json').read_text())
assert len(scanned)==80
bake=(district_work/'Logs/bake.log').read_text(errors='replace')
for row in scanned:
    if not row['overlaps']: continue
    stem='SM_'+row['key']
    assert 'HW geometry '+stem in bake,stem
    assert (district_work/('Mods/Highwater/Content/Works/'+stem+'.uasset')).stat().st_mtime_ns >= (district_work/('Raw/'+stem+'.json')).stat().st_mtime_ns
assert 'All district assets present' in (district_work/'pack-report.txt').read_text()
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
    'Darker conveyor openings, recessed markers and outlet indicators. Assigned outputs light up green. Unused outputs stay grey. The Production panel identifies the outlet for each product.\n\n'
    'Refined part finishes and packaging. Raw and crushed ores keep their existing appearance. Removed duplicate faces on 13 machines.\n\n'
    + ('HD edition with 512 px icons and 4K part materials.' if hd else 'Compact edition with 256 px icons and 2K part materials.')
    +' This update leaves recipes and progression unchanged.\n',encoding='utf-8')
print(dest,sha)
