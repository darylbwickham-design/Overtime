"""Validate candidate layout, rig, native payloads, cooked paths and source receipt."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT=Path(__file__).resolve().parents[2]
VERSION='8.2.6'


def check(valid, message):
    if not valid:
        raise ValueError(message)


def hash_file(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()


def manifest(folder,pattern='*'):
    return {p.relative_to(folder).as_posix():hash_file(p) for p in folder.rglob(pattern) if p.is_file()}


def main():
    parser=argparse.ArgumentParser()
    for arg in ('sdk','art','out','stage'):
        parser.add_argument('--'+arg,required=True,type=Path)
    args=parser.parse_args()
    out=args.out
    owner=args.sdk/'Mods/Highwater'
    art=args.art/'Mods/Highwater'
    cooked=art/'Saved/Cooked/Windows/FactoryGame/Mods/Highwater/Content'
    check(manifest(owner/'Source')==manifest(ROOT/'Source'),'SDK source differs')
    authored=manifest(ROOT/'Content','*.uasset')
    check(manifest(art/'Content','*.uasset')==authored,'Staged editor assets differ')
    paths={p.relative_to(cooked).as_posix() for p in cooked.rglob('*.uasset')}
    check(len(authored)==4179 and authored.keys()==paths,'Cooked path set differs')
    check(hash_file(args.stage/'Lance.bin')==(ROOT/'BuildTools/Rig/sha256.txt').read_text().strip(),'Rift rig')
    descriptor=json.loads((ROOT/'Highwater.uplugin').read_text())
    check(descriptor['SemVersion']==descriptor['VersionName']==VERSION and
          descriptor['GameVersion']=='>=588266 <588267','Version mismatch')
    check([e['Name'] for e in descriptor['Modules']]==['Highwater'],'Module set')
    win=out/f'Overtime-{VERSION}-Windows.zip'
    with zipfile.ZipFile(win) as z:
        entries=z.namelist()
        check(len(entries)==len(set(entries)) and z.testzip() is None,'ZIP integrity')
        files={p.relative_to(ROOT).as_posix():p for p in (ROOT/'Resources').rglob('*') if p.is_file()}
        for name in ('Highwater.uplugin','CHANGELOG-826.md','Industry.md','Journey.md','Commissioning.md'):
            files[name]=ROOT/name
        for store in ('Steam','EGS'):
            base='FactoryGame'+store
            dll=base+'-Highwater-Win64-Shipping.dll'
            mods=base+'-Win64-Shipping.modules'
            files['Binaries/Win64/'+dll]=owner/'Binaries/Win64'/dll
            files['Binaries/Win64/'+mods]=out/mods
            check(json.loads((out/mods).read_text())==dict(BuildId='SML',Modules=dict(Highwater=dll)),'Module map')
        for ext in ('pak','ucas','utoc'):
            name='HighwaterFactoryGame-Windows.'+ext
            files['Content/Paks/Windows/'+name]=args.stage/name
        check(set(entries)=={'Windows/'+name for name in files},'Unexpected Windows payload')
        payload={}
        for name,file in files.items():
            with z.open('Windows/'+name) as stream:
                digest=hashlib.file_digest(stream,'sha256').hexdigest()
            check(digest==hash_file(file),name)
            payload[name]=digest
    source=out/f'Overtime-{VERSION}-Source.zip'
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    with zipfile.ZipFile(source) as z:
        check(z.comment.decode()==commit and z.testzip() is None,'Source revision or CRC')
        names=set(z.namelist())
        check(not any(re.search(r'^(dist|QA|Prototype|Reference|ReleaseBaseline)/|\.dpapi$',n,re.I)
                      for n in names),'Non-source inputs in source archive')
        for name,digest in authored.items():
            check(hashlib.sha256(z.read('Content/'+name)).hexdigest()==digest,name)
        for name in manifest(ROOT/'Source'):
            check(z.read('Source/'+name).replace(b'\r\n',b'\n')==
                  (ROOT/'Source'/name).read_bytes().replace(b'\r\n',b'\n'),name)
    receipt={'source':commit,'version':VERSION,'assetCount':len(paths),'payload':payload,
             'rig':hash_file(args.stage/'Lance.bin'),'windows':hash_file(win),'sourceZip':hash_file(source)}
    (out/'build-receipt.json').write_text(json.dumps(receipt,indent=2,sort_keys=True))
    print('PASS',commit,len(entries),'Windows files',len(paths),'cooked assets, rig, native modules and source')


if __name__=='__main__':
    main()
