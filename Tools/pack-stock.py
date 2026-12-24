from pack import *
old=Path('D:/Highwater/Highwater-7.0.0')
dest=old.with_name('Highwater-7.0.1')
def cook_patch():
    cooked=art/'Saved/Cooked/Windows'
    folder=cooked/'FactoryGame/Mods/Highwater'
    data=folder/'Metadata'
    files=sorted(q for q in (folder/'Content/Works').glob('*') if q.suffix in ('.uasset','.ubulk','.uptnl'))
    assert len([q for q in files if q.suffix=='.uasset'])==len(list((work/'Raw').glob('SM_*.json')))+len(list((work/'Raw').glob('I_*.png')))+5
    out=work/'package'
    out.mkdir(exist_ok=True)
    prefix='HighwaterDistrictFactoryGame-Windows'
    toc=out/(prefix+'.utoc')
    pak=out/(prefix+'.pak')
    response=work/'patch.rsp'
    response.write_text(''.join(response_row(f,f.relative_to(folder).as_posix()) for f in files))
    command=work/'patch.io'
    command.write_text(f'-Output="{toc}" -ContainerName={prefix} -ResponseFile="{response}"\n')
    marker=work/'DistrictRevision.txt'
    marker.write_text('Overtime 8.0.0-dev.5' if 'OTFinish5' in work.parts else 'Overtime 8.0.0-dev.3')
    pr=work/'field.rsp'
    pr.write_text(response_row(marker,'Content/DistrictRevision.txt'))
    run_pak(pak,f'-create={pr}','-platform=Windows')
    run_pak(f"-CreateDLCContainer={art / 'Highwater.uplugin'}",f"-PackageStoreManifest={data/'packagestore.manifest'}",f"-CookedDirectory={cooked}",f"-ScriptObjects={data/'scriptobjects.bin'}",f"-Commands={command}",f"-BasedOnReleaseVersionPath={work/'Releases/HWBase/Windows'}","-compressionformats=Oodle","-compressmethod=Kraken","-compresslevel=4","-WriteBackMetadataToAssetRegistry=Disabled")
    listing=work/'Field.csv'
    run_pak(f'-ListContainer={toc}',f'-Csv={listing}')
    with listing.open(encoding='utf-8-sig',newline='') as f:
        names={Path(row['Filename']).name for row in csv.DictReader(f,skipinitialspace=True)}
    assert all(q.name in names for q in files if q.suffix=='.uasset'),names
    print('All district assets present')
cook_patch()


