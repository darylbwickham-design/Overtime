"""Build and check the Windows upload without altering the agreed release."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from hashlib import sha256
import json, shutil, csv, copy
mod=Path(__file__).resolve().parents[1]
root=mod.parents[1]
out=root/'output'/'Overtime-Dev'/'SMM-8.0.0-dev.3'
out.mkdir(parents=True,exist_ok=True)
art=root/'tmp'/'OTDistrictMerged'
base=Path('D:/Overtime/Overtime-7.0.2/SMM/Overtime.zip')
expected='94508c28665b05162501ed33e3d762de36461f03fcbf66440a44f6edaa0836ad'
def digest(file):
    with file.open('rb') as f:
        h=sha256()
        for chunk in iter(lambda:f.read(4*1024**2),b''):
            h.update(chunk)
        return h.hexdigest()
assert digest(base)==expected
assert json.loads((mod/'Highwater.uplugin').read_text(encoding='utf-8-sig'))['SemVersion']=='8.0.0-dev.3'
checks=json.loads((mod/'Design/cross-check.json').read_text())
assert checks['success'] and not checks['issues']
assert checks['stats']['highwaterBuildings']==80 and checks['stats']['independentHUB']==32
prefix='HighwaterDistrictFactoryGame-Windows'
dll='FactoryGameSteam-Highwater-Win64-Shipping.dll'
binary=root/'tmp'/'FL3121'/'Mods'/'Highwater'/'Binaries'/'Win64'/dll
assert binary.stat().st_mtime>=(mod/'Source/Highwater/Private/WorksCatalog.cpp').stat().st_mtime
assert 'Result: Succeeded' in (root/'tmp/devbuild.log').read_text(encoding='utf-8-sig')
assets={f.stem+'.uasset' for f in (art/'Raw').iterdir() if f.suffix in ('.png','.json')}|{'M_DPStock.uasset','M_DPFluid.uasset'}
with (art/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
    cooked={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
assert assets<=cooked,sorted(assets-cooked)[:10]
profiles=root/'tmp'/'OTProfiles'
expected_profiles={s['k'] for s in json.loads((mod/'Design/part-profiles.json').read_text())}
new_assets={p+k+'.uasset' for k in expected_profiles for p in ('SM_','I_')}|{'M_V3Stock.uasset','T_V3normal.uasset','T_V3finish.uasset','T_V3surface.uasset'}
with (profiles/'Field.csv').open(encoding='utf-8-sig',newline='') as f:
    found={Path(r['Filename']).name for r in csv.DictReader(f,skipinitialspace=True)}
assert new_assets<=found and assets.isdisjoint(new_assets), sorted(new_assets-found)[:10]
assets.update(new_assets)
changes={'Windows/Highwater.uplugin':mod/'Highwater.uplugin','Windows/Binaries/Win64/'+dll:binary}
stage=out/'Overtime-dev.partial'
target=out/'Highwater.zip'
with ZipFile(base) as source, ZipFile(stage,'w',compression=ZIP_DEFLATED,compresslevel=5) as dest:
    assert json.loads(source.read('Windows/Binaries/Win64/FactoryGameSteam-Win64-Shipping.modules'))['Modules']=={'Highwater':dll}
    assert source.read('Windows/Resources/Icon128.png')==(mod/'Resources/Icon128.png').read_bytes()
    assert len(source.infolist())==32 and changes.keys()<=set(source.namelist())
    for f in source.infolist():
        if f.filename in changes:
            dest.write(changes[f.filename],f.filename)
        else:
            with source.open(f) as src, dest.open(copy.copy(f),'w') as dst:
                shutil.copyfileobj(src,dst,4*1024**2)
    for art,prefix in [(art,prefix),(profiles,'HighwaterProfilesFactoryGame-Windows')]:
      for ext in ['.pak','.utoc','.ucas']:
        file=art/'package'/(prefix+ext)
        assert file.stat().st_size>0
        dest.write(file,'Windows/Content/Paks/Windows/'+file.name,compress_type=ZIP_STORED)
with ZipFile(stage) as z:
    assert len(set(z.namelist()))==len(z.infolist())==38
    hashes={}
    for item in z.infolist():
        with z.open(item) as src:
            h=sha256()
            for chunk in iter(lambda:src.read(4*1024**2),b''):
                h.update(chunk)
            hashes[item.filename[8:]]=h.hexdigest()
    for k,v in changes.items():
        assert sha256(z.read(k)).hexdigest()==digest(v)
    assert all(f.startswith('Windows/') and '..' not in f for f in z.namelist())
stage.replace(target)
result={'version':'8.0.0-dev.3','file':target.name,'bytes':target.stat().st_size,'sha256':digest(target),'source_release_sha256':expected,'assets':len(assets),'entries':38,'crc':'pass','live_test':False,'campaign':checks['stats']}
(out/'manifest.json').write_text(json.dumps(result,indent=2))
(out/'SHA256.txt').write_text(result['sha256']+'  '+target.name+'\n')
shutil.copyfile(mod/'Resources/Icon128.png',out/'Icon128.png')
import struct
png=(out/'Icon128.png').read_bytes()
assert struct.unpack('>II',png[16:24])==(128,128)
(out.parent/'Overtime.ico').write_bytes(struct.pack('<HHHBBBBHHII',0,1,1,128,128,0,0,1,32,len(png),22)+png)
template=(mod/'Tools/Play-dev3.ps1.in').read_text(encoding='utf-8-sig')
launcher=template.replace('@SHA256@',result['sha256']).replace('@FILES@',json.dumps(hashes))
(out.parent/'Play-dev3.ps1').write_text(launcher,encoding='ascii')
print(json.dumps(result))
