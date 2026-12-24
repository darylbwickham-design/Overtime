"""Build paired manual Steam HD and SMM Windows (Steam and Epic) packages.
Run with --prepare to restore the full texture containers before compiling.
Run without arguments after both shipping targets are built. No install or upload.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import argparse, hashlib, json, shutil, struct, subprocess, wave

source = Path(__file__).resolve().parents[1]
root = source.parents[1]
out = root/'output/Overtime-Dev'
mods = root/'tmp/HWPlay/FactoryGame/Mods'
sdk = root/'tmp/FL3121/Mods/Highwater'
cache = root/'tmp/OvertimeJourneyHD'
paks = 'Content/Paks/Windows/'
live = mods/'Highwater'/paks
base = 'HighwaterFactoryGame-Windows'
profiles = 'HighwaterProfilesFactoryGame-Windows'


def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(4*1024*1024),b''):
            h.update(block)
    return h.hexdigest()


class Store:
    """Read the local unsigned, single-partition UE v8 IoStore layout."""
    def __init__(self, t):
        assert t[:16]==b'-==--==--==--==-'
        v,h,n,num,stride,m,w,block,size,parts=struct.unpack_from('<10I',t,16)
        assert (v,h,stride,m,w,block,parts,t[80])==(8,144,12,1,32,65536,1,9)
        self.toc=t
        self.start=h+22*n+4*(int.from_bytes(t[84:88],'little')+int.from_bytes(t[96:100],'little'))
        self.end=self.start+num*stride
        assert t[self.end:self.end+5]==b'Oodle' and len(t)==self.end+m*w+size+n*24
        self.ids=[t[h+12*i:h+12*(i+1)] for i in range(n)]
        self.meta=len(t)-24*n
        self.hashes={key:t[self.meta+i*24:self.meta+i*24+20] for i,key in enumerate(self.ids)}
        self.sections=[]
        for i in range(n):
            pos=h+12*n+10*i
            offset=int.from_bytes(t[pos:pos+5],'big')
            length=int.from_bytes(t[pos+5:pos+10],'big')
            assert not offset%block and length>0
            self.sections.append((offset//block,(offset+length+block-1)//block))
        # Directory entries use chunk indices, not physical data offsets.
        at=self.end+m*w
        def number():
            nonlocal at
            at+=4
            return int.from_bytes(t[at-4:at],'little')
        def string():
            nonlocal at
            n=number()
            at+=n
            return t[at-n:at-1].decode('utf8')
        string()
        count=number()
        at+=16*count
        rows=[(number(),number(),number()) for _ in range(number())]
        strings=[string() for _ in range(number())]
        assert at==self.meta
        self.names={self.ids[i]:strings[k] for k,_,i in rows}


def prepare():
    cache.mkdir(parents=True,exist_ok=True)
    archive=out/'HD-8.0.0-dev.9/Highwater.zip'
    assert digest(archive)=='a9e8763bf78d757ace8a50fd489dca0bebd1266cc68e9c78614dc3ef67edc8fd'
    with ZipFile(archive) as z:
        for name in (base,profiles):
            key='Windows/'+paks+name
            hd=Store(z.read(key+'.utoc'))
            current=Store((live/(name+'.utoc')).read_bytes())
            assert hd.ids==current.ids and hd.names==current.names
            changes={k for k in hd.ids if hd.hashes[k]!=current.hashes[k]}
            images={k for k in changes if hd.names[k].startswith(('I_','T_'))}
            if name==base:
                assert len(images)==223 and images==changes
                with z.open(key+'.ucas') as src, (cache/(name+'.ucas')).open('wb') as dst:
                    shutil.copyfileobj(src,dst,4*1024*1024)
                result=hd.toc
            else:
                # Restore 512px icons and 4K atlases while keeping the newer mesh
                # headers and materials. HD and compact have identical ID order
                # and equal uncompressed lengths for every non-texture chunk.
                assert len(images)==528 and len(changes-images)==144
                assert sum(hd.names[k].startswith('I_') for k in images)==522
                result=bytearray(hd.toc)
                work=[None]*((hd.end-hd.start)//12)
                for i,k in enumerate(hd.ids):
                    use=hd if k in images else current
                    a,b=hd.sections[i]
                    c,d=use.sections[i]
                    assert b-a==d-c
                    p=144+len(hd.ids)*12+10*i+5
                    assert hd.toc[p:p+5]==use.toc[p:p+5]
                    for j in range(b-a):
                        work[a+j]=(use,c+j)
                    m=hd.meta+24*i
                    q=use.meta+24*i
                    result[m:m+24]=use.toc[q:q+24]
                data={hd:z.read(key+'.ucas'),current:(live/(name+'.ucas')).read_bytes()}
                with (cache/(name+'.ucas')).open('wb') as f:
                    for j,(use,index) in enumerate(work):
                        q=use.start+12*index
                        row=use.toc[q:q+12]
                        pos=int.from_bytes(row[:5],'little')
                        size=(int.from_bytes(row[5:8],'little')+15)&~15
                        pad=(-f.tell())%65536
                        if 0<pad<size:
                            f.write(bytes(pad))
                        m=hd.start+j*12
                        result[m:m+12]=f.tell().to_bytes(5,'little')+row[5:]
                        block=data[use][pos:pos+size]
                        assert len(block)==size
                        f.write(block)
                result=bytes(result)
            merged=Store(result)
            assert {k for k in current.ids if current.hashes[k]!=merged.hashes[k]}==images
            for toc in live.glob('*.utoc'):
                if toc.stem!=name:
                    assert images.isdisjoint(Store(toc.read_bytes()).ids),toc
            dest=cache/(name+'.utoc')
            dest.write_bytes(result)
            print(name,len(images),'HD chunks. All other chunks match current release.',flush=True)
            # Verify UE itself can load both TOCs and resolve the expected files.
            csv=cache/(name+'.csv')
            subprocess.run(['D:/UECSS87/Engine/Binaries/Win64/UnrealPak.exe',
                root/'tmp/OTDrill/FactoryGame.uproject', '-ListContainer='+str(dest), '-Csv='+str(csv)],
                check=True,creationflags=subprocess.CREATE_NO_WINDOW)
            listing=csv.read_text(encoding='utf-8-sig')
            assert all(hd.names[k] in listing for k in images)
    inventory={str(p.relative_to(root)):digest(p) for d in (cache,live) for n in (base,profiles)
               for p in (d/(n+'.utoc'),d/(n+'.ucas'))}
    (cache/'verified.json').write_text(json.dumps(inventory,indent=2)) 


def verify_payloads():
    """Decompress every staged block and compare UE's original BLAKE3 chunk hashes."""
    import ctypes as ct
    tool=ct.CDLL(str(root/'tmp/HWLogs/blockpack7.dll'))
    oodle=ct.CDLL('D:/UECSS87/Engine/Binaries/DotNET/AutomationTool/oo2core_9_win64.dll')
    ptr,size,num=ct.c_void_p,ct.c_ssize_t,ct.c_int
    unpack=oodle.OodleLZ_Decompress
    unpack.restype=size
    unpack.argtypes=[ptr,size,ptr,size,num,num,num,ptr,size,ptr,ptr,ptr,size,num]
    tool.digest20.argtypes=[ptr,size,ptr]
    tool.digest20.restype=None
    decoded=ct.create_string_buffer(65536)
    expected=ct.create_string_buffer(20)
    for name in (base,profiles):
        index=Store((cache/(name+'.utoc')).read_bytes())
        with (cache/(name+'.ucas')).open('rb') as src:
            for key,(start,end) in zip(index.ids,index.sections):
                chunk=bytearray()
                for i in range(start,end):
                    p=index.start+i*12
                    offset,n,length,method=(int.from_bytes(index.toc[p+l:p+r],'little')
                                              for l,r in ((0,5),(5,8),(8,11),(11,12)))
                    src.seek(offset)
                    data=src.read(n)
                    assert 0<length<=65536 and len(data)==n
                    if method:
                        assert method==1 and unpack(data,n,decoded,length,1,0,0,None,0,None,None,None,0,3)==length
                        data=decoded[:length]
                    assert len(data)==length
                    chunk.extend(data)
                tool.digest20(bytes(chunk),len(chunk),expected)
                assert expected.raw==index.hashes[key],key.hex()
        print(name,len(index.ids),'decompressed chunks verified.',flush=True)

def binaries(storefront):
    game='FactoryGame'+storefront
    dll=game+'-Highwater-Win64-Shipping.dll'
    modules=game+'-Win64-Shipping.modules'
    builds='Binaries/Win64/'
    f=sdk/builds/dll
    image=f.read_bytes()
    assert image.startswith(b'MZ') and game.encode('ascii') in image, f
    for debug in ('OvertimeProbe16','Photo811','MeterQA','HWIsolatedDeckTest','DeckQA','HWIsolatedHudTest','HUDQA'):
        assert debug.encode('utf-16le') not in image
    # The module-only compiler does not stage manifests. Match the loader's
    # build identifier independently for each storefront.
    meta=json.loads((mods/'SML'/builds/modules).read_text(encoding='utf-8-sig'))
    assert meta['BuildId'] and meta['Modules']['SML'].startswith(game+'-SML-')
    assert meta['Modules']['SML'].encode('ascii') in image, 'Expected a DLL linked to '+game+' SML'
    index={'BuildId':meta['BuildId'],'Modules':{'Highwater':dll}}
    return {builds+dll:f,builds+modules:json.dumps(index,indent=2).encode()}


def common():
    files={'Highwater.uplugin':source/'Highwater.uplugin'}
    for name in ('Commissioning.md','Industry.md','Journey.md'):
        files[name]=source/'Design'/name
    for kind in ('','Field','Stock','Profiles','District','Workshop','Rift','RiftMotion','Drill'):
        folder={'Rift':'OTRift','RiftMotion':'OTDetails/OTRift','Drill':'OTDrill'}.get(kind)
        directory=live
        if folder:
            art=root/'tmp'/folder
            directory=art/'package'
            listing=(art/'Rift.csv').read_text(encoding='utf-8-sig')
            assert all(asset in listing for asset in json.loads((art/'meshes.json').read_text()))
        for ext in ('pak','ucas','utoc'):
            name=f'Highwater{kind}FactoryGame-Windows.{ext}'
            files[paks+name]=directory/name
    files['Resources/Icon128.png']=source/'Resources/Icon128.png'
    sphere='Resources/Rift/MercerSphere.png'
    files[sphere]=source/sphere
    assert files[sphere].read_bytes()[16:26]==struct.pack('>IIBB',1254,1254,8,6)
    for icon in [f'Column{i}' for i in range(1,9)]:
        name=f'Resources/Rift/{icon}.png'
        files[name]=source/name
        assert files[name].read_bytes()[16:24]==struct.pack('>II',512,512)
    keys=set()
    for name in ('expedition-voice','radio'):
        keys.update(json.loads((source/'Design'/(name+'.json')).read_text(encoding='utf8')))
    assert len(keys)>=76
    for key in sorted(keys):
        name=key+'.wav'
        file=root/'tmp/OvertimeRadio'/name
        with wave.open(str(file)) as voice, wave.open(str(source/'Resources/Voice'/name)) as dry:
            assert (voice.getframerate(),voice.getnchannels(),voice.getsampwidth())==(24000,1,2)
            assert voice.getnframes()==dry.getnframes()+24000,key
        files['Resources/Voice/'+name]=file
    for k,v in files.items():
        assert v.is_file() and v.stat().st_size>0,k
    return files


def stage_content(prefix, entries):
    # Cooked containers take most of the packaging time. Cache their zip
    # streams by content so Steam and Epic can compile while this runs.
    chunks={rel:v for rel,v in entries.items() if rel.startswith(paks)}
    names={rel:digest(v) for rel,v in chunks.items()}
    target=cache/(prefix.rstrip('/')+'.zip')
    stamp=target.with_suffix('.json')
    if target.is_file() and stamp.is_file() and names==json.loads(stamp.read_text()):
        return target
    pending=target.with_suffix('.pending')
    with ZipFile(pending,'w',compression=ZIP_DEFLATED,compresslevel=1) as archive:
        for rel,value in chunks.items():
            archive.write(value,prefix+rel)
    pending.replace(target)
    stamp.write_text(json.dumps(names,sort_keys=True))
    return target


def write_zip(file, prefix, entries):
    staged=stage_content(prefix,entries)
    if file is None:
        return
    file.parent.mkdir(exist_ok=True,parents=True)
    pending=file.with_suffix('.pending')
    shutil.copyfile(staged,pending)
    with ZipFile(pending,'a',compression=ZIP_DEFLATED,compresslevel=1) as archive:
        for rel,value in entries.items():
            if rel.startswith(paks):
                continue
            if isinstance(value,bytes):
                archive.writestr(prefix+rel,value)
            else:
                archive.write(value,prefix+rel)
    with ZipFile(pending) as check:
        assert check.testzip() is None
        assert len(check.namelist())==len(entries)
        for rel,value in entries.items():
            if rel.endswith(('.modules','.dll','.uplugin','.md')):
                assert check.read(prefix+rel)==(value if isinstance(value,bytes) else value.read_bytes())
        summary={i.filename[len(prefix):]:(i.file_size,i.CRC) for i in check.infolist()}
    if prefix=='Windows/':
        assert pending.stat().st_size<1_000_000_000,pending.stat().st_size
    pending.replace(file)
    (file.parent/'SHA256.txt').write_text(digest(file)+'  '+file.name+'\n')
    print(file,file.stat().st_size,flush=True)
    return summary


def package(stage_only=False, steam_only=False, smm_only=False):
    from concurrent.futures import ThreadPoolExecutor
    verified=json.loads((cache/'verified.json').read_text())
    assert len(verified)==8 and all(digest(root/k)==v for k,v in verified.items())
    hd={paks+n+'.'+ext:cache/(n+'.'+ext) for n in (base,profiles) for ext in ('utoc','ucas')}
    if stage_only:
        entries=common()
        with ThreadPoolExecutor(max_workers=2) as pool:
            compact=pool.submit(write_zip,None,'Windows/',entries)
            full=pool.submit(write_zip,None,'Highwater/',entries|hd)
            compact.result()
            full.result()
        return
    manifest=json.loads((source/'Highwater.uplugin').read_text(encoding='utf-8-sig'))
    version=manifest['VersionName']
    assert manifest['SemVersion']==version and manifest['Version']==int(version.split('.')[0])
    assert manifest==json.loads((sdk/'Highwater.uplugin').read_text(encoding='utf-8-sig'))
    steam=binaries('Steam')
    epic={} if steam_only else binaries('EGS')
    dlls=[p for k,p in (steam|epic).items() if k.endswith('.dll')]
    assert steam_only or len(dlls)==2 and digest(dlls[0])!=digest(dlls[1])
    for f in (source/'Source').rglob('*'):
        if f.is_file() and f.suffix in ('.h','.cpp','.inl','.cs'):
            assert (sdk/f.relative_to(source)).read_bytes()==f.read_bytes(),f
            assert min(p.stat().st_mtime for p in dlls)>=(sdk/f.relative_to(source)).stat().st_mtime,f
    content=common()|steam
    steam_zip=out/f'HD-{version}/Overtime-{version}-Steam-HD.zip'
    smm_zip=out/f'SMM-{version}/Highwater.zip'
    if steam_only:
        write_zip(steam_zip,'Highwater/',content|hd)
        return
    if smm_only:
        assert digest(steam_zip)==(steam_zip.parent/'SHA256.txt').read_text().split()[0]
        with ZipFile(steam_zip) as z:
            b={i.filename.removeprefix('Highwater/'):(i.file_size,i.CRC) for i in z.infolist()}
        a=write_zip(smm_zip,'Windows/',content|epic)
    else:
        with ThreadPoolExecutor(max_workers=2) as pool:
            compact=pool.submit(write_zip,smm_zip,'Windows/',content|epic)
            full=pool.submit(write_zip,steam_zip,'Highwater/',content|hd)
            a,b=compact.result(),full.result()
    assert set(a)-set(b)==set(epic) and set(b)==set(content)
    assert {k for k in b if a[k]!=b[k]}==set(hd)
    print('Both builds verified. Only HD texture containers and Epic binaries differ.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--prepare', action='store_true',help='Stage and verify HD artwork only')
    parser.add_argument('--verify-art', action='store_true',help='Check each staged HD chunk against source hashes')
    parser.add_argument('--stage', action='store_true',help='Precompress content only')
    kind=parser.add_mutually_exclusive_group()
    kind.add_argument('--steam-only', action='store_true',help='Stage the manual HD build while EGS is compiling')
    kind.add_argument('--smm-only', action='store_true',help='Compare against the already tested HD build')
    args=parser.parse_args()
    if args.prepare:
        prepare()
    if args.verify_art:
        verify_payloads()
    if args.stage or not (args.prepare or args.verify_art):
        package(args.stage,args.steam_only,args.smm_only)
