"""Assemble the two Steam Windows builds locally from verified dev.5 baselines."""
import csv, hashlib, json, sys, shutil, copy
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
hd = '--hd' in sys.argv
flavour = 'HD' if hd else 'SMM'
out = root / 'output/Overtime-Dev'
base = out / (flavour+'-8.0.0-dev.5') / 'Torch-fix/Highwater.zip'
version = '8.0.0-dev.8'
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


assert digest(base)==('90ef373fd41ad584cc2786801fbc6576a844bb7f6e1cfa9c671b7cf24c1f4db0' if hd else 'fc6abaa1d6eb76e4c347e4bdfe898a4786549588f1cffd4b6abe624d337e272c')
binary=new['Windows/Binaries/Win64/'+dll].read_bytes()
for marker in ('HeadingPlaten','Portable Drive 6','Workshop Order','Sample Crusher','PortableDrive','CastStream','SM_Field%s','ServerWorkshop','FieldGuide','Matched Railway Axles','Sulphide Metallurgy'):
    assert marker.encode('utf-16-le') in binary or marker.encode() in binary,marker
work=root/'tmp/OTWorkshop6/OTProfiles'
assert 'All profile assets present' in (work/'pack-report.txt').read_text()
assert 'Failed to compile Material' not in (work/'Logs/cook.log').read_text(errors='replace')
with (work/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
    assets={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
expected={f.stem+'.uasset' for f in (work/'Raw').iterdir() if f.name.startswith(('SM_Field','I_Field','T_Field6','SM_P_V3_','I_P_V3_'))}
assert len(expected)==43 and (expected|{'M_Field6.uasset','SM_FieldGauge.uasset','SM_FieldPunch.uasset','SM_FieldLens.uasset'})<=assets
workshop={'Windows/Content/Paks/Windows/'+q.name:q for q in (work/'package').glob('HighwaterWorkshopFactoryGame-Windows.*') if q.suffix in ('.pak','.utoc','.ucas')}
assert len(workshop)==3
district=work/'early-district'
if (work/'early-pass.json').exists():
    for ext in ('.utoc','.ucas'):
        asset=district/('HighwaterDistrictFactoryGame-Windows'+ext)
        assert asset.is_file()
        new['Windows/Content/Paks/Windows/'+asset.name]=asset
parts=root/'tmp/OTParts6'/('HD' if hd else '')/'OTProfiles'
assert 'All profile assets present' in (parts/'pack-report.txt').read_text()
for ext in ('.utoc','.ucas','.pak'):
    asset=parts/'package'/('HighwaterProfilesFactoryGame-Windows'+ext)
    assert asset.is_file()
    new['Windows/Content/Paks/Windows/'+asset.name]=asset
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
    assert set(workshop).isdisjoint(old.namelist())
    for name,src in workshop.items():
        result.write(src,name)
    names=set(old.namelist())|set(workshop)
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

shutil.copyfile(mod/'Design/dev8-notes.md',target/'CHANGELOG.md')
print(dest,sha)
