"""Validate candidate layout, rig, native payloads, cooked paths and source receipt."""
import argparse
import csv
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


def container(index):
    prefix='../../../FactoryGame/Mods/Highwater/Content/'
    with index.open(encoding='utf-8-sig',newline='') as file:
        rows=list(csv.DictReader(file,skipinitialspace=True))
    headers=[r for r in rows if r['ChunkType']=='ContainerHeader']
    check(len(headers)==1,'IoStore header')
    files={}
    for row in rows:
        if row['ChunkType']=='ContainerHeader':
            continue
        path=row['Filename']
        check(path.startswith(prefix) and int(row['Size'])>0,path)
        name=path.removeprefix(prefix)
        check(name not in files,'Duplicate IoStore chunk '+name)
        files[name]=row['Hash']
    return files


def main():
    parser=argparse.ArgumentParser()
    for arg in ('sdk','art','out','stage'):
        parser.add_argument('--'+arg,required=True,type=Path)
    parser.add_argument('--container-list',type=Path,help='CSV from UnrealPak -ListContainer')
    parser.add_argument('--baseline-list',type=Path,help='8.2.5 container list for comparison')
    parser.add_argument('--extracted',type=Path,help='Fresh UnrealPak extraction of the companion .pak')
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
        for folder in ('Resources','BuildTools/Rig'):
            for name,digest in manifest(ROOT/folder).items():
                path=folder+'/'+name
                if path.endswith('.txt'):
                    check(z.read(path).strip()==(ROOT/path).read_bytes().strip(),path)
                else:
                    check(hashlib.sha256(z.read(path)).hexdigest()==digest,path)
        check(json.loads(z.read('Highwater.uplugin'))==descriptor,'Source plugin descriptor')
    receipt={'source':commit,'version':VERSION,'assetCount':len(paths),'payload':payload,
             'rig':hash_file(args.stage/'Lance.bin'),'windows':hash_file(win),'sourceZip':hash_file(source)}
    if args.container_list:
        index=container(args.container_list)
        expected={p.relative_to(cooked).as_posix() for p in cooked.rglob('*')
                  if p.suffix in {'.uasset','.ubulk','.uptnl'}}
        check(index.keys()==expected,'IoStore differs from cooked content')
        receipt['ioChunks']=len(index)
        receipt['ioIndex']=hash_file(args.container_list)
        if args.baseline_list:
            previous=container(args.baseline_list)
            check({n for n in previous if n.endswith('.uasset')}==paths,'Baseline asset set differs')
            receipt['changedChunks']=sorted(n for n in index.keys()|previous.keys() if index.get(n)!=previous.get(n))
            print('IoStore chunk changes from 8.2.5',len(receipt['changedChunks']))
        print('PASS IoStore inventory',len(index),'content chunks')
    if args.extracted:
        expected={'AssetRegistry.bin':hash_file(cooked.parent/'AssetRegistry.bin'),'Content/Lance.bin':receipt['rig']}
        check(manifest(args.extracted)==expected,'Companion PAK differs from staging files')
        receipt['pakFiles']=expected
        print('PASS extracted asset registry and Rift rig')
    (out/'build-receipt.json').write_text(json.dumps(receipt,indent=2,sort_keys=True))
    print('PASS',commit,len(entries),'Windows files',len(paths),'cooked assets, rig, native modules and source')


if __name__=='__main__':
    main()
