"""Publish a tested local reference without repacking or installing the game."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
from tempfile import TemporaryDirectory
import json,os,shutil,subprocess,sys
import pack

release=pack.root/'output'/'Highwater-2.0.0'
mod=pack.mod
manifest=release/'SHA256SUMS.txt'
tested=pack.root/'tmp'/'HWLogs'/'Highwater.html'
source='Highwater-2.0.0-source.zip'
steam='Highwater-2.0.0-Steam-Win64.zip'

def digest(f):
    return sha256(f.read_bytes()).hexdigest()
old={file:checksum for checksum,file in (line.split('  ',1) for line in manifest.read_text().splitlines())}
for file,checksum in old.items():
    assert Path(file).name==file and digest(release/file)==checksum,file
assert old[steam]=='7b5e77e87e9972b531f5140e7fd27016b27bc9c4d23faa27ceaec08d2f2e8037'
with ZipFile(release/steam) as z:
    assert len(z.namelist())==26
    for file in z.namelist():
        assert file.startswith('Highwater/') and '..' not in file
        assert z.read(file)==(release/file).read_bytes()
with TemporaryDirectory(dir=pack.root/'tmp') as tmp:
    stage=Path(tmp)
    subprocess.run(['node',str(mod/'Tools/phase-detail.cjs'),'--check'],check=True)
    subprocess.run(['node',str(mod/'Tools/worksbook.cjs')],env={**os.environ,'HW_GUIDE_DEST':tmp},check=True)
    assert digest(stage/'Highwater.html')==digest(tested),'Test this copy in HWLogs first'
    assert tested.read_text(encoding='utf-8').count('data:image/png;base64,')==117
    shutil.copy2(mod/'README.md',stage)
    shutil.copy2(mod/'Design/phase-detail.json',stage)
    pack.source_archive(stage)
    with ZipFile(stage/source) as z, ZipFile(release/source) as prev:
        assert z.testzip() is None
        for f in z.namelist():
            assert f.startswith('Highwater2/') and '..' not in f
            assert z.read(f)==(mod.parent/f).read_bytes(),f
        for f in prev.namelist():
            if '/Source/' in f or '/Resources/' in f or f.endswith('.uplugin'):
                assert z.read(f)==prev.read(f),f
    for f in [source,'README.md','phase-detail.json','Highwater.html']:
        os.replace(stage/f,release/f)
    files=sorted([k for k in set(old)|{'phase-detail.json'}],key=str.casefold)
    checks={f:digest(release/f) for f in files}
    for key in old.keys()-{source,'Highwater.html','README.md','phase-detail.json'}:
        assert checks[key]==old[key],key
    (stage/manifest.name).write_text(''.join(value+'  '+k+'\n' for k,value in checks.items()),encoding='ascii')
    os.replace(stage/manifest.name,manifest)
    print('Updated the guide and source. All Steam files and game sources match the prior verified release.')
