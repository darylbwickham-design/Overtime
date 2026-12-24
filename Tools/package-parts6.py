"""Assemble the two Steam Windows builds locally from verified dev.5 baselines."""
import csv, hashlib, json, sys, shutil, copy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
hd = '--hd' in sys.argv
flavour = 'HD' if hd else 'SMM'
out = root / 'output/Overtime-Dev'
work = root / 'tmp/OTFinish6' / ('HD/OTProfiles' if hd else 'OTProfiles')
base = out / (flavour+'-8.0.0-dev.5') / 'Highwater.zip'
version = '8.0.0-dev.5'
target = base.parent / 'Torch-fix'
target.mkdir(exist_ok=True)
dll = 'FactoryGameSteam-Highwater-Win64-Shipping.dll'
prefix = 'HighwaterProfilesFactoryGame-Windows'
new = {
    'Windows/Highwater.uplugin': mod / 'Highwater.uplugin',
    'Windows/Binaries/Win64/'+dll: root / 'tmp/FL3121/Mods/Highwater/Binaries/Win64' / dll,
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
    groups=json.loads((mod/'Design/review-groups.json').read_text())
    selected=groups['Rework']+groups['Detail']
    assert len(set(selected))==84
    baseline=root/'tmp/OTFinish5'/('HD/OTProfiles' if hd else 'OTProfiles')/'Raw'
    for part in selected:
        for file in ['I_P_V3_'+part+'.png','SM_P_V3_'+part+'.json']:
            assert digest(work/'Raw'/file)!=digest(baseline/file),file
    if '--check' in sys.argv:
        return
    with (work/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
        files={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
    expected={prefix+tag+'.uasset' for tag in names for prefix in ('SM_','I_')}
    expected.update({'M_V3Stock.uasset','T_V3finish.uasset','T_V3normal.uasset','T_V3surface.uasset'})
    expected.update({'M_Port5Dark.uasset','M_Port5Lamp.uasset'})
    expected.update('SM_Port5'+k+'.uasset' for k in ('BeltIn','BeltOut','PipeIn','PipeOut','Collar','Lining'))
    expected.update({'M_PortVoid.uasset','M_PortFalloff.uasset'})
    assert 'Verified depth falloff' in (work/'Logs/bake.log').read_text(errors='replace')
    assert 'Failed to compile Material' not in (work/'Logs/cook.log').read_text(errors='replace')
    assert b'M_PortFalloff' in (work/'Mods/Highwater/Content/Works/SM_Port5Lining.uasset').read_bytes()
    lining=json.loads((work/'Raw/SM_Port5Lining.json').read_text())
    ramp={}
    for (x,y,z),(nx,ny,nz),(u,v) in zip(lining['v'],lining['n'],lining['uv']):
        if x>44 or nx==1: continue
        assert ny*y+nz*(z-72.384)<0
        assert ramp.setdefault(x,u)==u
    values=[ramp[x] for x in sorted(ramp)]
    assert len(values)==11 and all(a<b for a,b in zip(values,values[1:]))
    assert values[0]<.001 and values[-1]>.99 and .24<values[5]<.26
    assert 'Verified unlit belt lining' in (work/'Logs/bake.log').read_text(errors='replace')
    assert b'M_PortVoid' in (work/'Mods/Highwater/Content/Works/SM_Port5Lining.uasset').read_bytes()
    assert 'All profile assets present' in (work/'pack-report.txt').read_text()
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
assert digest(base)==('86a8432687a02b27e62cb709eca9bdb8d37569e2091f2cd3411fbf514610a604' if hd else '7ba5ecacb7c2131b7f07b2e445633e6c80ffa38359289dddc96bc021d697fbf0')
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
notes=(base.parent/'CHANGELOG.md').read_text(encoding='utf-8').replace('Refined part finishes', 'Fixed mirrored Ground Chalk printing and package labels on belts. Rebuilt 34 parts and added detail to 50 more. Chalk Concrete now comes in a lidded tub. Cable Junction Box and Insulated Cable have new models and inventory icons. Refined part finishes')
(target/'CHANGELOG.md').write_text(notes.replace('The Production panel identifies the outlet for each product.', 'On machines with multiple outlets, read the symbols at the right of each output row while facing the outlets. A green chevron marks the assigned belt or pipe. Round symbols are pipes.').replace('Darker conveyor openings','Conveyor openings with a gradual fade from the lit rim to a black interior'),encoding='utf-8')
print(dest,sha)
