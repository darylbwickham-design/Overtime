"""Re-save verified editable bodies under the Classic mount in a private art project."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
snapshot = root / 'Reference/Alignment-Verified'
industry = snapshot / 'Modules/FactoryIndustry'
qa = snapshot / 'IndustryGrid/ModelQA'
plans = [row for row in json.loads((industry / 'Tools/grid_layout.json').read_text())['plans'] if row['slots']]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def resave():
    import unreal as u
    u.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous(['/Highwater/Works'], True)
    editor = u.get_editor_subsystem(u.StaticMeshEditorSubsystem) or u.get_default_object(u.StaticMeshEditorSubsystem)
    results = {}
    for plan in plans:
        name = plan['name']
        mesh = u.load_object(None, '/Highwater/Works/' + name + '.' + name)
        record = json.loads((qa / (name + '.saved.json')).read_text())
        mat = mesh.get_material(0).get_path_name()
        collision = str(mesh.get_editor_property('body_setup').get_editor_property('collision_trace_flag'))
        if (mat != '/Highwater/Works/' + record['material'].split('/')[-1] or
                editor.get_lod_count(mesh) != record['lods'] or collision != record['collision']):
            raise ValueError((name, mat, collision, record))
        if not u.EditorAssetLibrary.save_loaded_asset(mesh, False):
            raise ValueError(name)
        results[name] = dict(material=mat, collision=collision, lods=record['lods'])
        if len(results) % 5 == 0:
            u.SystemLibrary.collect_garbage()
    Path(os.environ['HW_GRID_REPORT']).write_text(json.dumps(results, indent=2))


def main(engine, art):
    import build
    if len(plans) != 78 or art.exists():
        raise ValueError("Require 78 verified bodies and a fresh project")
    shutil.copytree(root / 'BuildTools/Art', art)
    (art / 'Content').mkdir()
    build.copy_plugin(art / 'Mods/Highwater', True)
    work = art / 'Mods/Highwater/Content/Works'
    for plan in plans:
        name = plan['name']
        src = industry / 'Content/Works' / (name + '.uasset')
        record = json.loads((qa / (name + '.saved.json')).read_text())
        if digest(src) != record['asset'] or digest(qa / 'Raw' / (name + '.json')) != record['model']:
            raise ValueError(name)
        shutil.copy2(src, work)
    with (art / 'Config/DefaultEngine.ini').open('a') as ini:
        ini.write('\n[CoreRedirects]\n')
        for mount in ['FactoryIndustry', 'FactoryParts']:
            ini.write(f'+PackageRedirects=(OldName="/{mount}/",NewName="/Highwater/",MatchSubstring=true)\n')
    finish(engine, art)


def finish(engine, art):
    work = art / 'Mods/Highwater/Content/Works'
    report = art / 'grid.json'
    with (art / 'rebase.log').open('wb') as log:
        subprocess.run([engine / 'Binaries/Win64/UnrealEditor-Cmd.exe', art / 'FactoryGame.uproject',
                        '-run=pythonscript', f'-script={Path(__file__).resolve().as_posix()}', '-unattended', '-nullrhi',
                        '-NoSound', '-NoLiveCoding', '-NoP4', '-NoZenAutoLaunch', '-ddc=InstalledNoZenLocalFallback',
                        '-stdout'], env=dict(os.environ, HW_GRID_REPORT=str(report)), cwd=art, stdout=log, stderr=log, check=True)
    if len(json.loads(report.read_text())) != 78:
        raise ValueError("Incomplete rebase")
    assets = [work / (plan['name'] + '.uasset') for plan in plans]
    for asset in assets:
        data = asset.read_bytes()
        if b'/FactoryIndustry/' in data or b'/FactoryParts/' in data or b'/Highwater/Works/' not in data:
            raise ValueError(asset)
    for asset in assets:
        shutil.copy2(asset, root / 'Content/Works')


if 'HW_GRID_REPORT' in os.environ:
    resave()
elif __name__ == '__main__':
    main(*[Path(arg).resolve() for arg in sys.argv[1:]])
