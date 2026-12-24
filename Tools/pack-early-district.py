"""Remove only assets overridden by the early-machine container."""
import os
from pathlib import Path
os.environ['HW_ART6']=str(Path(__file__).resolve().parents[3]/'tmp/OTDistrictMerged')
from pack import *
early=root/'tmp/OTWorkshop6/OTProfiles'
replaced={'SM_'+k for k in json.loads((early/'early-pass.json').read_text())['assets']}
rows=(work/'patch.rsp').read_text().splitlines(True)
kept=[row for row in rows if Path(row.split('"')[1]).stem not in replaced]
assert len(kept)<len(rows)
out=early/'early-district'
out.mkdir(exist_ok=True)
response=out/'assets.rsp'
response.write_text(''.join(kept))
prefix='HighwaterDistrictFactoryGame-Windows'
toc=out/(prefix+'.utoc')
commands=out/'container.io'
commands.write_text(f'-Output="{toc}" -ContainerName={prefix} -ResponseFile="{response}"\n')
cooked=art/'Saved/Cooked/Windows'
data=cooked/'FactoryGame/Mods/Highwater/Metadata'
run_pak(f'-CreateDLCContainer={art/"Highwater.uplugin"}',f'-PackageStoreManifest={data/"packagestore.manifest"}',f'-CookedDirectory={cooked}',f'-ScriptObjects={data/"scriptobjects.bin"}',f'-Commands={commands}',f'-BasedOnReleaseVersionPath={work/"Releases/HWBase/Windows"}','-compressionformats=Oodle','-compressmethod=Kraken','-compresslevel=6','-WriteBackMetadataToAssetRegistry=Disabled')
listing=out/'assets.csv'
run_pak(f'-ListContainer={toc}',f'-Csv={listing}')
with listing.open(encoding='utf-8-sig',newline='') as f:
    actual={Path(r['Filename']).stem for r in csv.DictReader(f,skipinitialspace=True) if r['Filename'].endswith('.uasset')}
expected={Path(row.split('"')[1]).stem for row in kept if row.split('"')[1].endswith('.uasset')}
assert actual==expected and actual.isdisjoint(replaced)
print('Verified retained district assets',len(actual))
