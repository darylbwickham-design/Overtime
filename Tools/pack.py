import os,csv,json,subprocess,sys,shutil,hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED,ZIP_STORED,ZipFile
mod = Path(__file__).resolve().parents[1]
root = mod.parents[1]
work = Path(os.environ.get("HW_ART6",root / "tmp" / "HWArt6"))
destination = Path(os.environ.get("HW_DIST6",root/'output'/'Highwater-7.0.0'))
project = work / "FactoryGame.uproject"
art = work / "Mods" / "Highwater"
shipping = root / "tmp" / "FL3121" / "Mods" / "Highwater"
pak_tool = Path("D:/UECSS87/Engine/Binaries/Win64/UnrealPak.exe")
dll_name = "FactoryGameSteam-Highwater-Win64-Shipping.dll"
pack_name = "HighwaterFactoryGame-Windows"


def run_pak(*args):
    print("UnrealPak", args[0] if args else "", flush=True)
    subprocess.run([str(pak_tool), str(project), *map(str, args)], check=True,creationflags=subprocess.CREATE_NO_WINDOW)


def response_row(source, destination):
    return f'"{source}" "../../../FactoryGame/Mods/Highwater/{destination}" -compress\n'


def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as stream:
        for part in iter(lambda:stream.read(1024*1024),b''):
            h.update(part)
    return h.hexdigest()

def archive(base,target,files):
    with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for f in sorted(files):
            # IoStore has already compressed this container with Kraken.
            z.write(f,f.relative_to(base),compress_type=ZIP_STORED if f.suffix=='.ucas' else ZIP_DEFLATED)
    with ZipFile(target) as z:
        assert z.testzip() is None
    print(target.name,target.stat().st_size,digest(target))

def package_folder():
    if '--second-drive' in sys.argv:
        folder=Path('D:/HighwaterQA-700')
        assert folder.resolve()==folder and (folder/'HWPlay'/'FactoryGame'/'Mods'/'SML').is_dir()
        return folder/'package'
    return work/'package'

def main():
    cooked = art / "Saved" / "Cooked" / "Windows"
    cooked_mod = cooked / "FactoryGame" / "Mods" / "Highwater"
    metadata = cooked_mod / "Metadata"
    manifest = metadata / "packagestore.manifest"
    script_objects = metadata / "scriptobjects.bin"
    registry = cooked_mod / "AssetRegistry.bin"
    assert all(path.is_file() for path in (manifest, script_objects, registry)), cooked_mod

    data = json.loads((mod/'Design/campaign.json').read_text(encoding='utf-8'))
    keys = ['P_'+i['id'] for i in data['items']]+[b['id'] for b in data['buildings']]
    assets = {prefix+k for k in keys for prefix in ('SM_','I_')}
    assets.update({'M_Highwater','T_HWGrain','SM_Outcrop','SM_Span'})
    sheets=json.loads((mod/'Design/coatings.json').read_text())['sheets']
    assert len(sheets)==96
    for row in sheets:
        tag=row['tag']
        if tag!='Breaker': assets.add('MI_HW'+tag)
        for kind in ('Finish','Normal','Surface'):
            assets.add('T_HW'+tag+kind)
    drives=json.loads((mod/'Design/rigs.json').read_text(encoding='utf-8'))
    assets.update('SM_'+r['name'] for parts in drives.values() for r in parts)
    art_folder = cooked_mod / "Content" / "Works"
    headers = {path.stem for path in art_folder.glob("*.uasset")}
    assert headers == assets, (headers-assets,assets-headers)
    bulk=[art_folder/(name+'.ubulk') for name in assets if name.startswith('T_HW')]
    assert len(bulk)==289 and all(x.stat().st_size>2000000 for x in bulk), 'Texture missing high resolution bulk data'
    payload = sorted(path for path in art_folder.iterdir() if path.stem in assets
                     and path.suffix in {".uasset", ".ubulk", ".uptnl"})
    payload += sorted((cooked_mod / "Content").glob("ShaderArchive-Highwater-*.ushaderbytecode"))
    io_response = work / "IoStoreResponse.txt"
    io_response.write_text("".join(response_row(p, p.relative_to(cooked_mod).as_posix()) for p in payload), encoding="utf-8")
    pak_response = work / "PakResponse.txt"
    pak_response.write_text(response_row(registry, "AssetRegistry.bin"), encoding="utf-8")
    paks = package_folder()
    paks.mkdir(exist_ok=True)
    toc = paks / f"{pack_name}.utoc"
    pak = paks / f"{pack_name}.pak"
    commands = work / "IoStoreCommands.txt"
    commands.write_text(f'-Output="{toc}" -ContainerName={pack_name} -ResponseFile="{io_response}"\n', encoding="utf-8")
    run_pak(pak, f"-create={pak_response}", "-platform=Windows")
    run_pak(
        f"-CreateDLCContainer={art / 'Highwater.uplugin'}", f"-PackageStoreManifest={manifest}",
        f"-CookedDirectory={cooked}", f"-ScriptObjects={script_objects}", f"-Commands={commands}",
        f"-BasedOnReleaseVersionPath={work / 'Releases' / 'HWBase' / 'Windows'}",
        "-compressionformats=Oodle", "-compressmethod=Kraken", "-compresslevel=4",
        "-WriteBackMetadataToAssetRegistry=Disabled",
    )
    listing = work / "CookedAssets.csv"
    run_pak(f"-ListContainer={toc}", f"-Csv={listing}")
    with listing.open(encoding="utf-8-sig", newline="") as stream:
        entries = list(csv.DictReader(stream, skipinitialspace=True))
    expected_prefix = "../../../FactoryGame/Mods/Highwater/"
    cooked_assets = {Path(row["Filename"]).stem for row in entries if row["Filename"].endswith(".uasset")}
    assert cooked_assets == assets, cooked_assets
    assert all(row["Filename"].startswith(expected_prefix) for row in entries
               if row["ChunkType"] in {"ExportBundleData", "BulkData", "OptionalBulkData", "ShaderCodeLibrary"})
    run_pak(pak, '-test')
    print("Verified",len(assets),"cooked Highwater assets")
    # A verified container may be reused across native-only rebuilds.
    signature={f.name:digest(f) for f in (pak,toc,toc.with_suffix('.ucas'))}
    signature['source']=digest(mod/'Design'/'geometry.json')
    signature['charts']=digest(mod/'Design'/'coatings.json')
    (paks/'verified.json').write_text(json.dumps(signature,indent=2))
    if '--art' not in sys.argv:
        distribute()

def distribute():
    paks=package_folder()
    check=json.loads((paks/'verified.json').read_text())
    for ext in ('.ucas','.utoc','.pak'):
        assert digest(paks/(pack_name+ext))==check[pack_name+ext]
    assert check['source']==digest(mod/'Design'/'geometry.json') and check['charts']==digest(mod/'Design'/'coatings.json')
    data=json.loads((mod/'Design/campaign.json').read_text(encoding='utf-8'))
    assert (mod/'Source/Highwater/Private/WorksCatalog.cpp').read_bytes()==(shipping/'Source/Highwater/Private/WorksCatalog.cpp').read_bytes(), 'Rebuild without the test fixture'
    assert b'HWExercise' not in (shipping/'Source/Highwater/Private/WorksCatalog.cpp').read_bytes()
    binary=(shipping/'Binaries/Win64'/dll_name).read_bytes()
    for marker in ('HighwaterLab','HighwaterPreviews','QA previews complete','HWViewLab','QA film work','QA preparations=','HighwaterQA_RoundTrip'):
        if marker.encode('utf-16le') in binary:
            raise RuntimeError('Test module detected in shipping tree. Rebuild without -Fixture.')
    dist=destination
    dist.mkdir(parents=True,exist_ok=True)
    loose=paks.parent/'Unpacked' if '--second-drive' in sys.argv else dist
    plugin=loose/'Highwater'
    bins=plugin/'Binaries'/'Win64'
    dst=plugin/'Content'/'Paks'/'Windows'
    for f in (dst,bins,plugin/'Resources'):
        f.mkdir(exist_ok=True,parents=True)
    for ext in ('.ucas','.utoc','.pak'):
        target=dst/(pack_name+ext)
        if not target.exists() or digest(target)!=check[pack_name+ext]:
            shutil.copy2(paks/(pack_name+ext),dst)
    shutil.copy2(mod/'Highwater.uplugin',plugin)
    shutil.copy2(mod/'Resources/Icon128.png',plugin/'Resources')
    clips=json.loads((mod/'Design/audio.json').read_text(encoding='utf-8'))
    clips={k:v for k,v in clips.items() if k.startswith(('Study','Family'))}
    voices=plugin/'Resources/Voice'
    voices.mkdir(exist_ok=True)
    for k,v in clips.items():
        f=mod/'Resources/Voice'/(k+'.wav')
        assert hashlib.sha256(f.read_bytes()).hexdigest()==v['sha256'],k
        shutil.copy2(f,voices)
    shutil.copy2(shipping/'Binaries/Win64'/dll_name,bins)
    (bins/'FactoryGameSteam-Win64-Shipping.modules').write_text(json.dumps({'BuildId':'SML','Modules':{'Highwater':dll_name}}, indent=2))
    if '--stage' in sys.argv:
        stage=(paks.parent/'HWPlay' if '--second-drive' in sys.argv else root/'tmp/HWPlay')/'FactoryGame/Mods'
        assert (stage/'SML').is_dir() and stage.resolve()==stage
        shutil.copytree(plugin,stage/'Highwater',dirs_exist_ok=True)
    files=[f for f in plugin.rglob('*') if f.is_file()]
    assert len(files)==7+len(clips)==26,files
    steam_zip=dist/'Highwater-7.0.0-Steam-Win64.zip'
    archive(loose,steam_zip,files)
    companions(dist,steam_zip,archive)
    scripts=json.loads((mod/'Design/radio.json').read_text(encoding='utf-8'))
    scripts={k:v for k,v in scripts.items() if k in clips}
    assert scripts.keys()==clips.keys()
    radio=dist/'Highwater-7.0.0-Voice.zip'
    names={s['id']:s['title'] for s in data['schematics']}
    for phase in data['phases']:
        for kind in ('Trial','Order'):
            names[kind+str(phase['index'])]=phase['n']+(' flow trial' if kind=='Trial' else ' delivery')
    transcript=['Highwater   /   19 research calls','Synthesized with Google Cloud Text-to-Speech, US English WaveNet C.','Single channel, 24 kHz PCM. Includes endgame spoilers.','']
    with ZipFile(radio,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for index,(key,phrases) in enumerate(scripts.items(),1):
            leaf=f'{index:02d} {key} - {names[key]}'.replace(' & ',' and ')
            assert all(c.isalnum() or c in ' .-_' for c in leaf)
            transcript.extend([leaf+'  /  '+str(round(clips[key]['seconds'],1))+' s',*phrases,''])
            z.write(voices/(key+'.wav'),'Highwater Radio/'+leaf+'.wav')
        z.writestr('Highwater Radio/Transcript.txt','\r\n'.join(transcript).encode('utf-8'))
    with ZipFile(radio) as z:
        assert z.testzip() is None and len(z.namelist())==20
    print(radio.name,radio.stat().st_size,hashlib.sha256(radio.read_bytes()).hexdigest())
def companions(dist,steam_zip,archive):
    launcher=(mod/'Tools/play.ps1').read_text(encoding='utf-8').replace('RELEASE_HASH',digest(steam_zip))
    (dist/'Play Highwater.ps1').write_text(launcher,encoding='utf-8-sig')
    ps7=shutil.which('pwsh.exe')
    if not ps7 or not Path(ps7).is_relative_to(Path('C:/Program Files')):
        raise RuntimeError('This PC launcher needs PowerShell 7 installed under Program Files')
    batch=r'''@echo off
setlocal
set "hwps=POWERSHELL7"
if not exist "%hwps%" set "hwps=%ProgramFiles%\PowerShell\7\pwsh.exe"
if not exist "%hwps%" (
  echo PowerShell 7 is unavailable. See README.md for the manual installation.
  if /I not "%~1"=="-CheckOnly" pause
  exit /b 1
)
if /I "%~1"=="-CheckOnly" goto verify
"%hwps%" -NoLogo -NoProfile -File "%~dp0Play Highwater.ps1"
if errorlevel 1 pause
exit /b %errorlevel%
:verify
"%hwps%" -NoLogo -NoProfile -File "%~dp0Play Highwater.ps1" -CheckOnly
exit /b %errorlevel%
'''
    (dist/'Play Highwater.cmd').write_text(batch.replace('POWERSHELL7',ps7),encoding='ascii')
    shutil.copy2(mod/'README.md',dist/'README.md')
    shutil.copy2(mod/'Design'/'Highwater.html',dist/'Highwater.html')
    source_archive(dist)

def source_archive(dist):
    old_tools={'publish-guide.py','first-shift.cjs','guide.cjs','check-guide.cjs','intake.html','intake.cjs','planner.html','report.cjs','review.cjs','compare.cjs','part-book.cjs','part-book.html','check-parts.cjs','work-film.cjs','showroom.cjs','showroom.html','check-showroom.cjs','access-results.cjs','traversal.cjs','validate.cjs','ingame-review.html'}
    old_tools.update({'compare33.cjs','compare33.html','closeups33.cjs','cycles-film.cjs','check-film33.cjs','side-by-side.cjs','plus-audit.cjs','test-worksbook.cjs','worksbook.cjs','worksbook.html','atlas.cjs','atlas.js','atlas.css','baths.js','industries.js','panel.css','steel.js','view-game.ps1','phase-detail.cjs'})
    obsolete={'plane4.json','plane5.json','art4.cjs','cutback.json','phase-detail.json','plus-audit.json','returns.json','plane-check.json','ArtDirection.md','checks.json','progression.json','startup.json','recordings.json','factory-schedules.csv','landing.csv','recipes.csv','route-tests.csv','verify.cjs','start.cjs'}
    sources=[f for f in mod.rglob('*') if f.is_file() and not set(f.parts)&{'__pycache__','Binaries','Intermediate','Saved','Inventory-1.3'} and f.name not in old_tools|obsolete]
    archive(mod.parent,dist/'Highwater-7.0.0-source.zip',sources)

if __name__=='__main__':
    if '--relink' in sys.argv:
        distribute()
    elif '--source' in sys.argv:
        source_archive(destination)
    elif '--companions' in sys.argv:
        folder=destination
        companions(folder,folder/'Highwater-7.0.0-Steam-Win64.zip',archive)
    else:
        main()
