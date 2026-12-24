"""Pack the cooked induction hardware separately. Never bundle base game meshes."""
import os,sys
from pathlib import Path
detail='--detail' in sys.argv
drill='--drill' in sys.argv
base=Path(__file__).resolve().parents[3]/'tmp'
os.environ['HW_ART6']=str(base/'OTDrill' if drill else (base/'OTDetails' if detail else base)/'OTRift')
lance='--lance' in sys.argv
if lance: os.environ['HW_ART6']=str(base/'OTLance')
from pack import *
cooked=art/'Saved/Cooked/Windows'
folder=cooked/'FactoryGame/Mods/Highwater'
data=folder/'Metadata'
required={'M_Lance'} if lance else set(json.loads((work/'meshes.json').read_text()))|(set() if drill else {'M_RiftStroke'} if detail else {'M_Rift10'})
files=sorted(f for f in (folder/'Content/Works').iterdir() if f.stem in required and f.suffix in ('.uasset','.ubulk','.uptnl'))
assert {f.stem for f in files if f.suffix=='.uasset'}==required
out=work/'package'
out.mkdir(exist_ok=True)
prefix=('HighwaterDrill' if drill else 'HighwaterRiftMotion' if detail else 'HighwaterRift')+'FactoryGame-Windows'
if lance: prefix='HighwaterLanceFactoryGame-Windows'
toc=out/(prefix+'.utoc')
pak=out/(prefix+'.pak')
response=work/'rift.rsp'
response.write_text(''.join(response_row(f,f.relative_to(folder).as_posix()) for f in files))
command=work/'rift.io'
command.write_text(f'-Output="{toc}" -ContainerName={prefix} -ResponseFile="{response}"\n')
marker=work/'RiftRevision.txt'
marker.write_text('Overtime 8.2.2 | Field hardware' if drill else 'Overtime 8.0.0-dev.10 | Induction Core')
pr=work/'marker.rsp'
pr.write_text(response_row(marker,'Content/FieldHardware.txt' if drill else 'Content/RiftMotionRevision.txt' if detail else 'Content/RiftRevision.txt'))
if lance:
    rig=base/'RiftQC/LanceV/Content/Lance.bin'
    assert rig.stat().st_size==349011796
    pr.write_text(response_row(rig,'Content/Lance.bin'))
run_pak(pak,f'-create={pr}','-platform=Windows')
run_pak(f"-CreateDLCContainer={art/'Highwater.uplugin'}",f"-PackageStoreManifest={data/'packagestore.manifest'}",f"-CookedDirectory={cooked}",f"-ScriptObjects={data/'scriptobjects.bin'}",f"-Commands={command}",f"-BasedOnReleaseVersionPath={work/'Releases/HWBase/Windows'}","-compressionformats=Oodle","-compressmethod=Kraken","-compresslevel=4","-WriteBackMetadataToAssetRegistry=Disabled")
listing=work/'Rift.csv'
run_pak(f'-ListContainer={toc}',f'-Csv={listing}')
with listing.open(encoding='utf-8-sig',newline='') as f:
    actual={Path(row['Filename']).stem for row in csv.DictReader(f,skipinitialspace=True) if row['Filename'].endswith('.uasset')}
assert actual==required, (required-actual,actual-required)
print('Verified Rift assets',len(actual))
