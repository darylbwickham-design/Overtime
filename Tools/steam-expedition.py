from pathlib import Path
import zipfile,json,hashlib
base=Path(__file__).resolve().parents[3]
mod=base/'tmp/HWPlay/FactoryGame/Mods/Highwater'
dest=base/'output/Outpost'
dest.mkdir(exist_ok=True)
dll='Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll'
compiled=base/'tmp/FL3121/Mods/Highwater'
for name in ['Industry.inl','Industry.h','OutputGuide.inl','Dispatch.inl','Foundations.inl','ExpeditionSteps.inl','ExpeditionVoice.inl','WorksVoice.inl','Radio.cpp','RiftReward.inl','OutpostCompass.inl','RiftBrace.inl','RiftHead.inl','RiftReceiver.inl','RiftBarrel.inl','Works.cpp','WorksPreview.h','RiftList.inl','Expedition.cpp','Station.cpp','Works.h','Fieldwork.cpp','RiftParts.inl','RiftSkin.inl']:
    src=Path('Source/Highwater/Private')/name
    assert (compiled/src).read_bytes()==(base/'mods/OvertimeDev'/src).read_bytes(),name
    assert (compiled/dll).stat().st_mtime >= (compiled/src).stat().st_mtime,name
for name in ['Logbook.cpp','OutpostOptions.h','OutpostOptions.cpp','MineHead.cpp','MineHead.h','SiteUtilities.cpp','SiteUtilities.h','FieldStand.cpp','WorksCatalog.cpp','RiftWeld.inl','OutpostPower.inl','OutpostFootprint.h']:
    src=Path('Source/Highwater/Private')/name
    assert (compiled/src).read_bytes()==(base/'mods/OvertimeDev'/src).read_bytes(),name
    assert (compiled/dll).stat().st_mtime >= (compiled/src).stat().st_mtime,name
overrides={dll:compiled/dll}
for folder,kind in [('OTDrill','Drill'),('OTRift','Rift'),('OTDetails/OTRift','RiftMotion')]:
    root=base/'tmp'/folder
    listing=(root/'Rift.csv').read_text(encoding='utf-8-sig')
    assert all(asset in listing for asset in json.loads((root/'meshes.json').read_text()))
    for ext in ['pak','ucas','utoc']:
        f=root/'package'/f'Highwater{kind}FactoryGame-Windows.{ext}'
        overrides['Content/Paks/Windows/'+f.name]=f
voice=base/'tmp/OvertimeRadio'
masters=base/'mods/OvertimeDev/Resources/Voice'
import wave
keys=set(json.loads((base/'mods/OvertimeDev/Design/expedition-voice.json').read_text()))
assert len(keys)==36
keys.update(json.loads((base/'mods/OvertimeDev/Design/radio.json').read_text()))
for key in sorted(keys):
    file=voice/(key+'.wav')
    assert 44<file.stat().st_size<1024*1024
    with wave.open(str(file)) as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(24000,1,2)
        with wave.open(str(masters/file.name)) as dry:
            assert w.getnframes()==dry.getnframes()+24000,key
            assert file.stat().st_mtime>=(masters/file.name).stat().st_mtime,key
    overrides['Resources/Voice/'+file.name]=file
source=base/'mods/OvertimeDev'
manifest=json.loads((source/'Highwater.uplugin').read_text(encoding='utf-8-sig'))
assert manifest==json.loads((compiled/'Highwater.uplugin').read_text(encoding='utf-8-sig'))
assert any(p['Name']=='Wwise' and p['Enabled'] for p in manifest['Plugins'])
version=manifest['VersionName']
assert version==manifest['SemVersion']=='8.1.1'
assert manifest['Version']==int(version.split('.')[0]), 'SMM requires Version to match the SemVersion major'
guide=source/'Design/Commissioning.md'
charges=[row for row in guide.read_text(encoding='utf8').splitlines() if row.startswith('| Rift ')]
assert len(charges)==9 and all(row.count('1 × Mercer Sphere')==1 for row in charges)
binary=overrides[dll].read_bytes()
assert 'OvertimeProbe16'.encode('utf-16le') not in binary
assert 'Outpost Sphere pickup %s material=%s'.encode('utf-16le') in binary
assert 'MeterQA'.encode('utf-16le') not in binary
files={'Commissioning.md':guide,'Industry.md':source/'Design/Industry.md'}
for folder in ['Binaries','Resources','Content']:
    for f in sorted((mod/folder).rglob('*')):
        if f.is_file() and f.suffix in ['.pak','.ucas','.utoc','.dll','.modules','.wav','.png']:
            rel=f.relative_to(mod).as_posix()
            if not rel.startswith('Resources/Voice/'):
                files[rel]=f
files.update(overrides)
assert sum(k.endswith('.utoc') for k in files)==9
assert sum(k.endswith('.wav') for k in files)==76
assert json.loads(files['Binaries/Win64/FactoryGameSteam-Win64-Shipping.modules'].read_text())['Modules']['Highwater']==Path(dll).name
def package(file,prefix):
    file.parent.mkdir(exist_ok=True,parents=True)
    pending=file.with_suffix('.pending')
    with zipfile.ZipFile(pending,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=1) as z:
        z.writestr(prefix+'Highwater.uplugin',json.dumps(manifest,indent=2))
        for rel,f in files.items():
            z.write(f,prefix+rel)
    with zipfile.ZipFile(pending) as z:
        assert len(z.namelist())==len(files)+1
        assert json.loads(z.read(prefix+'Highwater.uplugin'))==manifest
        assert z.read(prefix+dll)==binary
        assert z.testzip() is None
        signature={k[len(prefix):]:(z.getinfo(k).CRC,z.getinfo(k).file_size) for k in z.namelist()}
    if prefix=='Windows/':assert pending.stat().st_size<1_000_000_000
    pending.replace(file)
    print(file,file.stat().st_size,flush=True)
    return signature

steam=package(dest/f'Overtime-Outpost-Campaign-{version}-Steam.zip','Highwater/')
smm=package(base/'output/Overtime-Dev'/f'SMM-{version}'/'Highwater.zip','Windows/')
assert steam==smm
