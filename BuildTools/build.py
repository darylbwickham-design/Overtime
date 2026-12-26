"""Build classic Overtime with a local SML project and a separate content-only cook project."""
from pathlib import Path
import argparse, hashlib, json, shutil, subprocess, zipfile

ROOT = Path(__file__).resolve().parents[1]
STEM = "HighwaterFactoryGame-Windows"
TARGETS = ("FactoryGameSteam", "FactoryGameEGS")


def copy_plugin(owner, art):
    if owner.exists():
        raise FileExistsError(f"Use a clean project. Plugin already exists at {owner}")
    owner.mkdir(parents=True)
    if art:
        descriptor = dict(FileVersion=3, FriendlyName="Highwater Art", Version=1, CanContainContent=True)
        (owner / "Highwater.uplugin").write_text(json.dumps(descriptor))
        shutil.copytree(ROOT / "Content", owner / "Content")
    else:
        shutil.copy2(ROOT / "Highwater.uplugin", owner)
        for folder in ("Source", "Resources"):
            shutil.copytree(ROOT / folder, owner / folder)


def assemble_rig(stage):
    source = ROOT / "BuildTools/Rig"
    rig = stage / "Lance.bin"
    with rig.open("wb") as out:
        for part in sorted(source.glob("Lance.[0-9][0-9]")):
            with part.open("rb") as inp:
                shutil.copyfileobj(inp, out)
    with rig.open("rb") as inp:
        if hashlib.file_digest(inp, "sha256").hexdigest() != (source / "sha256.txt").read_text().strip():
            raise ValueError("Incomplete Rift rig")
    return rig


def containers(engine, art, stage, rig):
    owner = art / "Mods/Highwater"
    project = art / "FactoryGame.uproject"
    pak = engine / "Binaries/Win64/UnrealPak.exe"
    sandbox = owner / "Saved/Cooked/Windows"
    plugin = sandbox / "FactoryGame/Mods/Highwater"
    meta = plugin / "Metadata"
    content = plugin / "Content"
    mount = "../../../FactoryGame/Mods/Highwater"
    files = sorted(f for f in content.rglob("*") if f.suffix in {".uasset", ".ubulk", ".uptnl"})
    authored = {f.relative_to(ROOT / "Content") for f in (ROOT / "Content").rglob("*.uasset")}
    cooked = {f.relative_to(content) for f in files if f.suffix == ".uasset"}
    if len(authored) != 4179 or cooked != authored:
        raise ValueError(f"Cook mismatch: {len(cooked)} assets, missing {authored-cooked}, extra {cooked-authored}")
    response = stage / "io.rsp"
    response.write_text("".join(f'"{f}" "{mount}/Content/{f.relative_to(content).as_posix()}" -compress\n'
                                for f in files), encoding="utf8")
    commands = stage / "io.commands"
    commands.write_text(f'-Output="{stage / STEM}.utoc" -ContainerName={STEM} -ResponseFile="{response}"\n', encoding="utf8")
    compression = ["-compressionformats=Oodle", "-compressmethod=Kraken", "-compresslevel=4"]
    subprocess.run([pak, project, f"-CreateDLCContainer={owner / 'Highwater.uplugin'}",
                    f"-PackageStoreManifest={meta / 'packagestore.manifest'}", f"-CookedDirectory={sandbox}",
                    f"-ScriptObjects={meta / 'scriptobjects.bin'}", f"-Commands={commands}", *compression,
                    "-WriteBackMetadataToAssetRegistry=Disabled"], check=True, cwd=art)
    loose = stage / "pak.rsp"
    loose.write_text(f'"{rig}" "{mount}/Content/Lance.bin"\n"{plugin / "AssetRegistry.bin"}" "{mount}/AssetRegistry.bin"\n', encoding="utf8")
    subprocess.run([pak, stage / (STEM + ".pak"), f"-create={loose}", "-compress", *compression], check=True, cwd=art)


def package(owner, stage, dest):
    version = json.loads((ROOT / "Highwater.uplugin").read_text())["SemVersion"]
    output = dest / f"Overtime-{version}-Windows.zip"
    files = {ROOT / name: name for name in ("Highwater.uplugin", "Commissioning.md", "Industry.md", "Journey.md", "CHANGELOG-826.md")}
    for file in (ROOT / "Resources").rglob("*"):
        if file.is_file():
            files[file] = file.relative_to(ROOT).as_posix()
    for target in TARGETS:
        for suffix in ("-Highwater-Win64-Shipping.dll", "-Win64-Shipping.modules"):
            name = target + suffix
            file = owner / "Binaries/Win64" / name
            if suffix.endswith(".modules"):
                file = dest / name
                file.write_text(json.dumps({"BuildId": "SML", "Modules": {
                    "Highwater": target + "-Highwater-Win64-Shipping.dll"}}, indent=2), newline="\n")
            files[file] = "Binaries/Win64/" + name
    for ext in (".pak", ".utoc", ".ucas"):
        files[stage / (STEM + ext)] = "Content/Paks/Windows/" + STEM + ext
    with zipfile.ZipFile(output, "x") as archive:
        for path, name in files.items():
            archive.write(path, "Windows/" + name)
    with zipfile.ZipFile(output) as archive:
        if archive.testzip() is not None:
            raise ValueError("ZIP integrity failure")
    print(output)


def main():
    parser = argparse.ArgumentParser()
    for name in ("engine", "sdk", "art", "out"):
        parser.add_argument("--" + name, required=True, type=Path)
    args = parser.parse_args()
    engine, sdk, art, dest = (p.resolve() for p in (args.engine, args.sdk, args.art, args.out))
    if art.exists() or not (sdk / "FactoryGame.uproject").is_file():
        parser.error("Supply a prepared SDK and a new art directory")
    stage = dest / "stage"
    stage.mkdir(parents=True)
    rig = assemble_rig(stage)
    owner = sdk / "Mods/Highwater"
    copy_plugin(owner, False)

    for target in TARGETS:
        subprocess.run([engine / "Build/BatchFiles/Build.bat", target, "Win64", "Shipping",
                        f"-Project={sdk / 'FactoryGame.uproject'}", "-Module=Highwater", "-NoHotReload",
                        "-NoUBTMakefiles", "-DisableAdaptiveUnity", "-MaxParallelActions=5", "-NoUBA"], check=True)
    cook(engine, art, stage, rig)
    package(owner, stage, dest)


def cook(engine, art, stage, rig):
    shutil.copytree(ROOT / "BuildTools/Art", art)
    (art / "Content").mkdir()
    copy_plugin(art / "Mods/Highwater", True)
    subprocess.run([engine / "Binaries/Win64/UnrealEditor-Cmd.exe", art / "FactoryGame.uproject",
                    "-run=cook", "-targetplatform=Windows", "-DLCName=Highwater",
                    "-BasedOnReleaseVersion=SMLNonExistentBasedOnReleaseVersion", "-AllowUncookedAssetReferences",
                    "-errorOnEngineContentUse", f"-CookDir={art / 'Mods/Highwater/Content'}", "-unattended",
                    "-nullrhi", "-NoSound", "-NoSplash", "-NoLiveCoding", "-NoP4", "-NoZenAutoLaunch",
                    "-ddc=InstalledNoZenLocalFallback", "-stdout", "-NoAssetRegistryCache"], check=True, cwd=art)
    containers(engine, art, stage, rig)


if __name__ == "__main__":
    main()
