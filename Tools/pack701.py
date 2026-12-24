from pack import *
old=Path('D:/Highwater/Highwater-7.0.0')
dest=old.with_name('Highwater-7.0.1')
def cook_patch():
    cooked=art/'Saved/Cooked/Windows'
    folder=cooked/'FactoryGame/Mods/Highwater'
    data=folder/'Metadata'
    files=sorted(q for q in (folder/'Content/Works').glob('*') if q.suffix in ('.uasset','.ubulk','.uptnl'))
    assert len([q for q in files if q.suffix=='.uasset'])==8
    out=work/'package'
    out.mkdir(exist_ok=True)
    prefix='HighwaterFieldFactoryGame-Windows'
    toc=out/(prefix+'.utoc')
    pak=out/(prefix+'.pak')
    response=work/'patch.rsp'
    response.write_text(''.join(response_row(f,f.relative_to(folder).as_posix()) for f in files))
    command=work/'patch.io'
    command.write_text(f'-Output="{toc}" -ContainerName={prefix} -ResponseFile="{response}"\n')
    marker=work/'FieldRevision.txt'
    marker.write_text('Highwater 7.0.1')
    pr=work/'field.rsp'
    pr.write_text(response_row(marker,'Content/FieldRevision.txt'))
    run_pak(pak,f'-create={pr}','-platform=Windows')
    run_pak(f"-CreateDLCContainer={art / 'Highwater.uplugin'}",f"-PackageStoreManifest={data/'packagestore.manifest'}",f"-CookedDirectory={cooked}",f"-ScriptObjects={data/'scriptobjects.bin'}",f"-Commands={command}",f"-BasedOnReleaseVersionPath={work/'Releases/HWBase/Windows'}","-compressionformats=Oodle","-compressmethod=Kraken","-compresslevel=4","-WriteBackMetadataToAssetRegistry=Disabled")
    listing=work/'Field.csv'
    run_pak(f'-ListContainer={toc}',f'-Csv={listing}')
    with listing.open(encoding='utf-8-sig',newline='') as f:
        names={Path(row['Filename']).name for row in csv.DictReader(f,skipinitialspace=True)}
    assert all(q.name in names for q in files if q.suffix=='.uasset'),names
    print('All eight field assets present')
def release():
    dll=shipping/'Binaries/Win64'/dll_name
    assert b'HWProductOreCopper' in dll.read_bytes() or 'HWProductOreCopper'.encode('utf-16le') in dll.read_bytes()
    assert json.loads((mod/'Design/cross-check.json').read_text())['success']
    dest.mkdir(exist_ok=True)
    package=dest/'Highwater-7.0.1-Steam-Win64.zip'
    source=old/'Highwater-7.0.0-Steam-Win64.zip'
    with ZipFile(source) as base, ZipFile(package,'w',allowZip64=True) as z:
        assert len(base.namelist())==26
        for name in base.namelist():
            if name.endswith(dll_name):z.write(dll,name,ZIP_DEFLATED)
            elif name.endswith('Highwater.uplugin'):z.write(mod/'Highwater.uplugin',name)
            else:
                with base.open(name) as i,z.open(name,'w') as o:shutil.copyfileobj(i,o,1024*1024)
        for ext in ('utoc','ucas','pak'):
            part=work/'package'/('HighwaterFieldFactoryGame-Windows.'+ext)
            z.write(part,'Highwater/Content/Paks/Windows/'+part.name)
    with ZipFile(package) as z:
        assert len(z.namelist())==29 and not z.testzip()
    launcher=(mod/'Tools/play.ps1').read_text().replace('7.0.0','7.0.1').replace('RELEASE_HASH',digest(package)).replace('Count -ne 26','Count -ne 29').replace('Keep Highwater 6 saves on 6.0.1.','Keep older worlds on their original release.')
    (dest/'Play Highwater.ps1').write_text(launcher,encoding='utf-8-sig')
    shutil.copy2(old/'Play Highwater.cmd',dest/'Play Highwater.cmd')
    shutil.copy2(mod/'PATCH-701.md',dest/'README.md')
    print(package,digest(package))
if __name__=='__main__':
    if '--release' in sys.argv:release()
    else:cook_patch()
