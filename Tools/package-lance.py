"""Build a local Lance test variant from the last compact release."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import json,hashlib,shutil,sys
steam_only='--steam-only' in sys.argv
mod=Path(__file__).resolve().parents[1]
root=mod.parents[1]
out=root/'output/Overtime-Dev'
dest=root/'tmp/OTLance/Steam' if steam_only else out/'SMM-8.1.1-Lance-V'
dest.mkdir(exist_ok=True)
work=root/'tmp/OTLance'
base=out/'SMM-8.1.1/Highwater.zip'
update={'Windows/Highwater.uplugin':mod/'Highwater.uplugin'}
for store,log in [('Steam','steam'),('EGS','egs')]:
    if steam_only and store=='EGS':continue
    dll=f'FactoryGame{store}-Highwater-Win64-Shipping.dll'
    src=root/'tmp/FL3121/Mods/Highwater/Binaries/Win64'/dll
    data=src.read_bytes()
    assert src.stat().st_mtime>(mod/'Source/Highwater/Private/LanceRuntime.inl').stat().st_mtime and 'Lance rig ready'.encode('utf-16-le') in data
    assert f'FactoryGame{store}-ProceduralMeshComponent'.encode() in data
    update['Windows/Binaries/Win64/'+dll]=src
for ext in ('pak','utoc','ucas'):
    file=work/'package'/('HighwaterLanceFactoryGame-Windows.'+ext)
    assert file.stat().st_size
    update['Windows/Content/Paks/Windows/'+file.name]=file
temp=dest/'Highwater.pending'
with ZipFile(base) as z,ZipFile(temp,'w',compression=ZIP_DEFLATED,compresslevel=2) as target:
    for info in z.infolist():
        if info.filename in update or (steam_only and '/FactoryGameEGS-' in info.filename):continue
        # Read using the source compression method. Keep cooked containers stored.
        with z.open(info) as src,target.open(info.filename,'w') as dst:
            shutil.copyfileobj(src,dst,2**20)
    for name,file in update.items():target.write(file,name)
with ZipFile(temp) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(set(z.namelist()))
    assert json.loads(z.read('Windows/Highwater.uplugin'))['SemVersion']=='8.1.1'
temp.replace(dest/'Highwater.zip')
with (dest/'Highwater.zip').open('rb') as f:
    h=hashlib.sha256()
    for block in iter(lambda:f.read(4194304),b''):h.update(block)
    digest=h.hexdigest()
(dest/'SHA256.txt').write_text(digest+'  Highwater.zip\n')
print(dest,digest)
