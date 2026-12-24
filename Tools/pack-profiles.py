from pack import *
old=Path('D:/Highwater/Highwater-7.0.0')
dest=old.with_name('Highwater-7.0.1')
def cook_patch():
    cooked=art/'Saved/Cooked/Windows'
    folder=cooked/'FactoryGame/Mods/Highwater'
    data=folder/'Metadata'
    files=sorted(q for q in (folder/'Content/Works').glob('*') if q.suffix in ('.uasset','.ubulk','.uptnl'))
    assert len([q for q in files if q.suffix=='.uasset'])==len(list((work/'Raw').glob('SM_*.json')))+len(list((work/'Raw').glob('I_*.png')))+4+int((folder/'Content/Works/M_PortFalloff.uasset').exists())+int((folder/'Content/Works/M_PortVoid.uasset').exists())+(2 if (work/'Raw/SM_Port5Lining.json').exists() else 0)+(3 if (work/'early-pass.json').exists() else 0)
    out=work/'package'
    out.mkdir(exist_ok=True)
    grid9=(work/'grid9.json').exists()
    if grid9:
        files=[f for f in files if f.stem!='SM_Fittingtable']
        required={'SM_'+row['key'] for row in json.loads((work/'grid9.json').read_text())}
        assert len(required)==80 and required<={f.stem for f in files if f.suffix=='.uasset'}
    field6=(work/'Raw/SM_FieldMotor.json').exists()
    prefix='HighwaterWorkshopFactoryGame-Windows' if field6 else 'HighwaterProfilesFactoryGame-Windows'
    toc=out/(prefix+'.utoc')
    pak=out/(prefix+'.pak')
    response=work/'patch.rsp'
    response.write_text(''.join(response_row(f,f.relative_to(folder).as_posix()) for f in files))
    command=work/'patch.io'
    command.write_text(f'-Output="{toc}" -ContainerName={prefix} -ResponseFile="{response}"\n')
    marker=work/'ProfilesRevision.txt'
    marker.write_text('Overtime 8.0.0-dev.9' if grid9 else 'Overtime 8.0.0-dev.6' if field6 or 'OTParts6' in work.parts else 'Overtime 8.0.0-dev.5' if (work/'Raw/SM_Port5Lining.json').exists() else 'Overtime 8.0.0-dev.4')
    pr=work/'field.rsp'
    pr.write_text(response_row(marker,'Content/WorkshopRevision.txt' if field6 else 'Content/ProfilesRevision.txt'))
    run_pak(pak,f'-create={pr}','-platform=Windows')
    run_pak(f"-CreateDLCContainer={art / 'Highwater.uplugin'}",f"-PackageStoreManifest={data/'packagestore.manifest'}",f"-CookedDirectory={cooked}",f"-ScriptObjects={data/'scriptobjects.bin'}",f"-Commands={command}",f"-BasedOnReleaseVersionPath={work/'Releases/HWBase/Windows'}","-compressionformats=Oodle","-compressmethod=Kraken","-compresslevel=6" if grid9 else "-compresslevel=4","-WriteBackMetadataToAssetRegistry=Disabled")
    listing=work/'Field.csv'
    run_pak(f'-ListContainer={toc}',f'-Csv={listing}')
    with listing.open(encoding='utf-8-sig',newline='') as f:
        names={Path(row['Filename']).name for row in csv.DictReader(f,skipinitialspace=True)}
    assert all(q.name in names for q in files if q.suffix=='.uasset'),names
    print('All profile assets present')
cook_patch()


