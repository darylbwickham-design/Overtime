"""Package the Windows alpha using the existing verified compact V7 asset container."""
import hashlib,json,shutil,os
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
mod=Path(__file__).resolve().parents[1]
raise SystemExit('Release packaging is disabled in OvertimeDev. Use Tools/dev-package.py.')
releases=Path('D:/Highwater')
out=Path('D:/Overtime/Overtime-7.0.2/SMM')
out.mkdir(exist_ok=True,parents=True)
dll='FactoryGameSteam-Highwater-Win64-Shipping.dll'
binary=mod.parents[1]/'tmp/FL3121/Mods/Highwater/Binaries/Win64'/dll
code=(mod/'Source/Highwater/Private/WorksCatalog.cpp').read_text()
data=json.loads((mod/'Design/descriptions.json').read_text())
lines=[v for group in data.values() for v in group.values()]
assert len(lines)==len(set(lines))==349
assert all('TEXT("'+x+'")' in code for x in lines)
assert all(x not in code for x in ['Standard output at 100%','Also available at the Craft Bench','Research includes '])
raw=binary.read_bytes()
assert all(line.encode('utf-16le') in raw for line in lines)
desc=json.loads((mod/'Highwater.uplugin').read_text())
assert desc['SemVersion']==desc['VersionName']=='7.0.2'
desc['Version']=8
desc['Description']='BROKEN WIP. Overtime will be completely overhauled. Use a throwaway save and expect to start over. Windows Steam CL 588266 only.'
target=out/'Overtime.staging.zip'
with ZipFile(releases/'Highwater-7.0.0/SMM/Highwater.zip') as base, ZipFile(releases/'Highwater-7.0.1/Highwater-7.0.1-Steam-Win64.zip') as patch, ZipFile(target,'w',ZIP_DEFLATED,compresslevel=6) as z:
    for name in base.namelist():
        if name.endswith('/'+dll):z.writestr(name,raw)
        elif name=='Windows/Highwater.uplugin':z.writestr(name,json.dumps(desc,indent=2))
        elif name=='Windows/Resources/Icon128.png':z.writestr(name,(mod/'Resources/Icon128.png').read_bytes())
        elif name.endswith('.ucas'):
            with base.open(name) as src,z.open(name,'w') as dst:shutil.copyfileobj(src,dst,1024*1024)
        else:z.writestr(name,base.read(name))
    for n in patch.namelist():
        if n.startswith('Highwater/Content/Paks/Windows/HighwaterFieldFactoryGame-Windows.'):
            z.writestr('Windows/'+n.split('/',1)[1],patch.read(n),compress_type=ZIP_STORED if n.endswith('.ucas') else ZIP_DEFLATED)
    stock=Path(os.environ['HW_ART6'])/'package'
    for ext in ['pak','utoc','ucas']:
        name='HighwaterStockFactoryGame-Windows.'+ext
        z.write(stock/name,'Windows/Content/Paks/Windows/'+name,compress_type=ZIP_STORED if ext=='ucas' else ZIP_DEFLATED)
with ZipFile(target) as z:
    assert len(set(z.namelist()))==len(z.namelist())==32
    assert all(n.startswith('Windows/') and '..' not in n for n in z.namelist())
    assert z.testzip() is None and target.stat().st_size < 1000000000
    assert z.read('Windows/Binaries/Win64/'+dll)==raw
    assert json.loads(z.read('Windows/Highwater.uplugin'))==desc
    assert z.read('Windows/Resources/Icon128.png')==(mod/'Resources/Icon128.png').read_bytes()
shutil.copyfile(mod/'Resources/Icon128.png',out/'Icon128.png')
shutil.copyfile(mod/'Design/descriptions.json',out/'descriptions.json')
shutil.copyfile(mod/'CHANGELOG-702.md',out/'Changelog.md')
shutil.copyfile(mod/'SMR-LISTING.md',out/'Listing.md')
with target.open('rb') as f: checksum=hashlib.file_digest(f,'sha256').hexdigest()
(out/'SHA256.txt').write_text(checksum+'  Overtime.zip\n')
target=target.replace(out/'Overtime.zip')
print(target,target.stat().st_size,checksum)


