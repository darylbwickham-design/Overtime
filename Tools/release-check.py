"""Check the Highwater 6.0.1 archive, preview test and clean startup.

The previous 6.0.0 simulation and artwork reports remain baseline evidence only.
"""
from __future__ import annotations

import hashlib
import os
import json
import re
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

VERSION = "6.0.1"
BASELINE = "6.0.0"
MOD = Path(__file__).resolve().parents[1]
ROOT = MOD.parents[1]
DEST = Path(os.environ.get("HW_DIST6",ROOT / "output" / f"Highwater-{VERSION}"))
STAGED = ROOT / "tmp/HWPlay/FactoryGame/Mods"
if not STAGED.exists() and Path("D:/HighwaterQA-600/HWPlay/FactoryGame/Mods").exists():
    STAGED = Path("D:/HighwaterQA-600/HWPlay/FactoryGame/Mods")
LOGS = ROOT / "tmp/HWLogs"
STEAM = DEST / f"Highwater-{VERSION}-Steam-Win64.zip"
SOURCE = DEST / f"Highwater-{VERSION}-source.zip"
VOICE = DEST / f"Highwater-{VERSION}-Voice.zip"
DLL = "FactoryGameSteam-Highwater-Win64-Shipping.dll"
MODULES = "Highwater/Binaries/Win64/FactoryGameSteam-Win64-Shipping.modules"
MARKERS = (
    "HighwaterLab", "HighwaterPreviews", "QA previews complete", "HighwaterTransport", "HighwaterRadioTest", "HighwaterReadback",
    "QA preparations=", "QA survey visit", "QA access hologram", "HWAccessTest",
    # The test switch is a complete C string. HWWorksPreview is a shipping class.
    "HighwaterQA_RoundTrip", "HWViewLab", "HWWork\0", "QA film work", "HWBelts",
    "QA parts loaded=", "QA belt line=", "HighwaterOil", "QA oil", "HighwaterCarrier", "HighwaterBackhaul",
    "HighwaterBelts", "HighwaterResearch", "HighwaterTraverse", "QA belts complete", "QA research complete", "QA traverse", "QA backhaul", "HighwaterSolvent", "QA solvent", "HighwaterElevator", "HWExercise",
    "QA bootstrap", "QA stock assignments=", "QA retired visible=", "QA output ",
)


def require(ok, message):
    # Shipping checks must still run under Python's -O option.
    if not ok:
        raise ValueError(message)


def read(name):
    return json.loads((MOD / "Design" / name).read_text(encoding="utf-8-sig"))


def digest(stream):
    h = hashlib.sha256()
    for chunk in iter(lambda: stream.read(4 * 1024 * 1024), b""):
        h.update(chunk)
    return h.hexdigest()


def sha(path):
    with path.open("rb") as stream:
        return digest(stream)


def same_file(z, name, *paths):
    # Reading to EOF checks the member CRC and avoids another full decompression
    # of the large texture and mesh containers.
    with z.open(name) as stream:
        value = digest(stream)
    for path in paths:
        require(sha(path) == value, f"{z.filename}: {name} differs from {path}")
    return value


def members(z, root):
    names = z.namelist()
    require(len(names) == len({n.casefold() for n in names}), f"Duplicate path in {z.filename}")
    for name in names:
        bits = name.split("/")
        require(len(bits) >= 2 and bits[0] == root and "\\" not in name and ":" not in name
                and not any(not p or p in (".", "..") or p.endswith((" ", ".")) for p in bits),
                f"Unexpected path in {z.filename}: {name}")
    return set(names)


def verify_steam(clips):
    files = {"Highwater/Highwater.uplugin", "Highwater/Resources/Icon128.png", MODULES,
             f"Highwater/Binaries/Win64/{DLL}"}
    files.update(f"Highwater/Content/Paks/Windows/HighwaterFactoryGame-Windows.{ext}"
                 for ext in ("ucas", "utoc", "pak"))
    files.update(f"Highwater/Resources/Voice/{key}.wav" for key in clips)
    compiled = ROOT / 'tmp/FL3121/Mods/Highwater/Binaries/Win64' / DLL
    payload = {}
    with ZipFile(STEAM) as z:
        names = members(z, "Highwater")
        require(len(files) == 26 and names == files, f"Unexpected Steam contents: {names ^ files}")
        metadata = json.loads(z.read("Highwater/Highwater.uplugin"))
        require(metadata["VersionName"] == metadata["SemVersion"] == VERSION
                and metadata["Version"] == 60001 and metadata["GameVersion"] == ">=588266 <588267", "Wrong plugin version or game build")
        require(json.loads(z.read(MODULES)) == {"BuildId": "SML", "Modules": {"Highwater": DLL}},
                "Incorrect Steam module manifest")
        binary = z.read(f"Highwater/Binaries/Win64/{DLL}")
        require(binary.startswith(b"MZ"), "Missing Windows shipping binary")
        for marker in MARKERS:
            require(all(marker.encode(fmt) not in binary for fmt in ("utf-16le", "ascii")),
                    f"Fixture marker in shipping DLL: {marker}")
        for name in sorted(names):
            require(z.getinfo(name).file_size > 0, f"Empty Steam file: {name}")
            payload[name] = same_file(z, name, STAGED / name)
        require(sha(compiled) == payload[f"Highwater/Binaries/Win64/{DLL}"], "DLL differs from clean build")
        for rel in ("Highwater.uplugin", "Resources/Icon128.png"):
            require(sha(MOD / rel) == payload["Highwater/" + rel], f"Stale {rel}")
        for key, clip in clips.items():
            name = f"Highwater/Resources/Voice/{key}.wav"
            require(payload[name] == clip["sha256"] == sha(MOD / f"Resources/Voice/{key}.wav"),
                    f"Stale research audio: {key}")
    return payload


def verify_voice(c, clips, payload):
    script = {k: v for k, v in read("radio.json").items() if k.startswith(("Study", "Family"))}
    require(len(script) == 19 and script.keys() == clips.keys(), "Research call keys differ")
    titles = {s["id"]: s["title"] for s in c["schematics"]}
    with ZipFile(VOICE) as z:
        transcript = "Highwater Radio/Transcript.txt"
        names = members(z, "Highwater Radio")
        expected = {transcript}
        text = z.read(transcript).decode("utf-8").splitlines()
        for n, (key, phrases) in enumerate(script.items(), 1):
            leaf = f"{n:02d} {key} - {titles[key]}".replace(" & ", " and ")
            title = f"{leaf}  /  {round(clips[key]['seconds'], 1)} s"
            require(text.count(title) == 1, f"Transcript header missing for {key}")
            start = text.index(title) + 1
            require(text[start:start + len(phrases)] == phrases, f"Wrong transcript for {key}")
            name = "Highwater Radio/" + leaf + ".wav"
            expected.add(name)
            require(same_file(z, name) == payload[f"Highwater/Resources/Voice/{key}.wav"],
                    f"Steam audio differs from voice archive: {key}")
        require(names == expected, f"Unexpected voice contents: {names ^ expected}")


def verify_source():
    # pack.py excludes retired tools, local inventory dumps and build caches.
    # Validate every member against its source. Require the complete native
    # project, runtime resources, generated reports and current release tools.
    required = {"Highwater.uplugin", "README.md"}
    required.update(f.relative_to(MOD).as_posix() for folder in ("Source", "Resources")
                    for f in (MOD / folder).rglob("*") if f.is_file() and "__pycache__" not in f.parts)
    required.update("Tools/" + name for name in (
        "pack.py", "release-check.py", "play.ps1", "smoke.ps1", "preview6.inl", "verify-runtime.cjs",
        "catalog.cjs", "network.cjs", "plant4.cjs", "process-map.cjs", "site-kits.cjs",
        "gallery6.cjs", "gallery6.html", "construction4.cjs", "construction4.html", "cross-check.cjs", "research6.cjs", "belt6.inl", "mam6.inl", "traverse6.inl", "research-test.cjs", "port6-check.cjs", "Art/parts6.cjs", "Art/field6.cjs", "Art/metal6.cjs", "Art/process6.cjs"))
    required.update("Design/" + name + ".json" for name in (
        "native-test", "cross-check", "stock", "campaign", "audio", "radio",
        "geometry", "rigs", "coatings", "operation-check", "clearance", "plane6", "research-lines"))
    with ZipFile(SOURCE) as z:
        paths = members(z, MOD.name)
        missing = {f"{MOD.name}/{rel}" for rel in required} - paths
        require(not missing, f"Source package incomplete: {sorted(missing)}")
        for name in sorted(paths):
            path = MOD.parent / name
            require(path.resolve().is_relative_to(MOD) and path.suffix.lower() not in {
                ".dll", ".exe", ".pak", ".ucas", ".utoc", ".sav", ".pdb", ".pyc"},
                f"Unexpected source file: {name}")
            same_file(z, name, path)


def verify_design(c):
    sizes = {k: len(c[k]) for k in ("items", "buildings", "siteKits", "phases", "retire")}
    require(sizes == dict(items=220, buildings=32, siteKits=550, phases=5, retire=11),
            f"Wrong 6.0 roster: {sizes}")
    require(c["stock"] == read("stock.json"), "stock.json differs from campaign.json")
    cross = read("cross-check.json")
    require(cross["success"] and not cross["issues"], "Campaign reachability failed")
    for key, value in {"highwaterRecipes": len(c["recipes"]), "highwaterBuildings": len(c["buildings"]),
                       "items": len(c["items"]), "stockConstruction": sum(bool(p.get("build")) for p in c["stock"]),
                       "redirects": len(c["redirects"]), "retired": len(c["retire"]),
                       "siteKits": len(c["siteKits"])}.items():
        require(cross["stats"][key] == value, f"Stale cross-check.json: {key}")
    geometry, rigs, coatings = read("geometry.json"), read("rigs.json"), read("coatings.json")
    plant_ids = {b["id"] for b in c["buildings"]}
    require(set(rigs) == plant_ids, "Rig list differs from facility list")
    icons = len(plant_ids) + len(c["items"])
    require(len(geometry) == icons + 2 + sum(map(len, rigs.values())), "Mesh count differs from rigs")
    require(coatings["mapSize"] == 4096 and len(coatings["sheets"]) == 93
            and sorted(k for sheet in coatings["sheets"] for k in sheet["meshes"]) == sorted(geometry),
            "Coatings do not cover all meshes exactly once")
    planes = read("plane6.json")
    require(planes["meshes"] == len(geometry) and planes["triangles"] == sum(m["tris"] for m in geometry.values())
            and planes["remainingPairs"] == planes["crossPairs"] == 0 and planes["poses"] >= 6*len(plant_ids),
            "Incomplete coplanar-face checks")
    clearance = read("clearance.json")["result"]
    require({q["id"] for q in clearance} == plant_ids and all(min(q["margins"]) >= -.02 for q in clearance),
            "Machine envelope check failed")
    operation = read("operation-check.json")
    require(operation["version"] == BASELINE and {p["machine"] for p in operation["machines"]} == plant_ids
            and operation["customRecipes"] == len(c["recipes"]), "Stale operation check")
    return len(geometry) + icons


def expected_runtime(c, assets):
    cards = [p for p in c["stock"] if p["kind"] == "schematic"]
    costs = sum(x.get("i") is not None for x in cards)
    grants = sum(bool(x.get("grant")) for x in cards)
    retired = len(c["retire"])
    return (
        f"Highwater vanilla BeginPlay recipes={len(c['stock']) - len(cards)} schematics={len(cards)} "
        f"costs={costs} grants={grants} added={grants + 1} errors=0",
        f"Highwater routing BeginPlay redirects={len(c['redirects'])} retired={retired} grants={retired} errors=0",
        "HighwaterCheck orders=5 errors=0",
        f"HighwaterCheck retained {assets}/{assets} meshes and icons",
    )


def contains(label, text, tags):
    for tag in tags:
        require(tag in text, f"{label} missing {tag!r}")


def verify_rendered(c, runtime):
    # The reload intentionally names a fixture-created save. The module doing
    # the loading must be the production one, with no fixture command flags.
    start = "?sessionName=HighwaterQA?startloc=GrassFields?skipOnboarding=1"
    load = "?loadgame=HighwaterQA_RoundTrip"
    counts = []
    for file, command, other in (("clean6newgame.log", start, load), ("clean6reload.log", load, start)):
        log = (LOGS / file).read_text(encoding="utf-8-sig", errors="replace")
        contains(file, log, (*runtime, command, "-RenderOffScreen", "588266", "SML: 3.12.1",
                             f"Highwater: {VERSION}", "Highwater radio decoded 19/19",
                             f"Loaded {len(c['recipes'])} processes, {len(c['buildings'])} plants, "
                             f"{len(c['schematics'])} schematics and 5 orders"))
        if command == load:
            contains(file, log, ("World Serialization (load):",))
        for bad in (other, "-NullRHI", "Fatal error:", "Assertion failed:", "LogHighwater: Error:",
                    "Unhandled Exception", "Fallback category", "Failed to connect conveyor components",
                    "HighwaterLab", "HWViewLab", "LogHighwater: Display: QA "):
            require(bad not in log, f"{file}: {bad}")
        for line in log.splitlines():
            if "LogSave: Error:" in line:
                require(not re.search(r"Highwater|HW(?:Plant|Part|Logbook|Outcrop|Make|Place)", line), line)
            if "LogHighwater:" in line:
                require(not re.search(r"\berrors=[1-9]", line), line)
        count = re.findall(r"LogConveyorItemSubSystem: Initialized (\d+) conveyor items", log)
        require(count and len(set(count)) == 1 and int(count[0]) >= len(c["items"]), f"{file}: conveyors")
        counts.append(count[0])
    require(counts[0] == counts[1], "Conveyor item count changed across reload")


def verify_native(c, runtime):
    report = read("native-test.json")
    require(report["version"] == BASELINE and report["target"] == "Steam CL523335 / SML 3.12.1",
            "Wrong version or target in native-test.json")
    batches = report["batches"]
    selected = set(batches["stock"])
    redirects = {r["id"]: r["to"] for r in c["redirects"]}
    require(selected <= redirects.keys() and len(selected) == len(batches["stock"])
            and {redirects[k] for k in selected} == set(redirects.values()),
            "Stock batch tests do not cover all replacement producers")
    recipes, plants, cards = (len(c[k]) for k in ("recipes", "buildings", "schematics"))
    mines = sum(bool(q.get("node")) for q in c["recipes"])
    routes = sum(bool(q.get("route")) for q in c["recipes"])
    total = recipes - mines - routes + len(selected)
    require(batches["mines"] == mines == 6 and batches["manifests"] == routes == 24 and
            batches["manufactured"] == recipes - mines - routes, "Missing spatial recipe checks")
    for lab, marker in (("belts", "machines=32 belts=73 pipes=41 verified=114 ladders=34 walkways=27 floorHits=81"), ("civil", "stages=1/2/4/8"), ("rope", "metres=68 out=72 return=2"),
                        ("steam", "circuits=3 pipes=3"), ("mine", "heads=2 transfers=1")):
        contains(lab, "\n".join(report[lab]), (f"QA {lab} complete {marker}",))
    contains("Pawn traversal", "\n".join(report["traverse"]), ("QA traverse complete ladders=34 climbs=34 landings=34 snapped=27 built=27 crossed=27",))
    contains("MAM", "\n".join(report["research"]), ("QA research complete studies=59 links=128 grants=137",))
    require(batches["custom"] == recipes and batches["total"] == total, "Stale batch counts")
    fresh, reload = ("\n".join(report[k]) for k in ("production", "reload"))
    bench = sum(bool(r.get("hand")) for r in c["recipes"])
    contains("native production", fresh, (
        *runtime, "QA bootstrap start=1 crush=1 sheet=1 forge=1 gear=1 late=0",
        f"QA listed={cards} owned={cards} gun={plants} bench={bench} processes={recipes}",
        f"QA preparations={total} circuits={total}", f"QA output {total}/{total}",
        f"QA stock assignments={len(selected)} granted=", "QA retired visible=0",
        "QA tin extractable 8/8", "QA save complete=1"))
    contains("native reload", reload, (*runtime[:3], "QA district restored endpoints=2 marked=1 lots=2",
        f"QA restored machines={total} recipes={total} batches={total} powered={total} "
        f"generators={total} owned={cards} tin=8 books=1 trials=0 deposited=5"))
    for phase in c["phases"]:
        n = phase["index"]
        items = sum(phase["i"].values()) - (5 if n == 1 else 0)
        contains("native reload", reload, (f"QA paid phase={n} items={items} ready=1",))
    for flag, log in enumerate((fresh, reload)):
        m = re.search(fr"QA access reload={flag} .*", log)
        require(m, "Missing access tests")
        for check in ("machines", "ladders", "climb", "dismount", "floor", "route",
                      "entry", "snaps", "compatible"):
            result = re.search(fr"\b{check}=(\d+)/(\d+)", m.group())
            require(result and int(result[1]) > 0 and result[1] == result[2], f"Failed {check} test")
    contains("backhaul", "\n".join(report["backhaul"]),
             ("QA backhaul complete laps=4 belts=3 delivered=12 tools=1 remaining=0",))
    oil = "\n".join(report["oil"])
    contains("oil works", oil, ("QA oil connected units=5 pipes=5 crudeL=48000",
                              "QA oil resumed extraL=24000", "QA oil complete pellets="))
    first = re.search(r"QA oil resumed extraL=24000 pellets=(\d+) coke=(\d+)", oil)
    last = re.search(r"QA oil complete pellets=(\d+) coke=(\d+) crudeL=0", oil)
    require(first and last and int(first[1]) >= 15 and int(first[2]) >= 24
            and int(last[1]) >= int(first[1])+12 and int(last[2]) >= int(first[2])+24,
            "Oil delivery did not restart or produce both cuts")
    for feed in (48000, 72000):
        require(re.search(fr"suppliedL={feed} .*balanced=1", oil), "Unbalanced oil flow")
    flow = "\n".join(report["solvent"])
    contains("solvent", flow, ("QA solvent connected mill=1 reactor=1 pipes=2 wafers=18 filters=5 solventL=18000",
                               "QA solvent complete polished=18 coke=5", "expectedL=13000"))
    delta = re.search(r"deltaL=([-+.\deE]+)", report["solvent"][-1])
    require(delta and abs(float(delta[1])) < 1 and re.search(r"spentPipeL=[1-9]", flow)
            and re.search(r"freshPipeL=[1-9]", flow), "Solvent balance or delivery failed")
    return total


def verify_documents(c):
    require((DEST / "README.md").read_bytes() == (MOD / "README.md").read_bytes(), "Stale README.md")
    guide = (DEST / "Highwater.html").read_text(encoding="utf-8-sig")
    require("Highwater" in guide and "Construction.html" in guide, "Missing link to Construction.html")
    html = (DEST / "Construction.html").read_text(encoding="utf-8-sig")
    require('href="Highwater.html"' in html, "Missing link to Highwater.html")
    # Read the embedded JSON only. Never execute the guide or launcher in this checker.
    marker = "const {rows,examples,materials,pictures,freight}="
    data, _ = json.JSONDecoder().raw_decode(html, html.index(marker) + len(marker))
    rows = {r["id"]: r for r in data["rows"]}
    require(len(rows) == len(data["rows"]) == len(c["siteKits"]) + len(c["buildings"]),
            "Construction desk coverage differs from the campaign")
    icons = {"HW_" + b["id"] for b in c["buildings"]}
    icons.update(key for key in data["materials"] if key.startswith("HW_"))
    require(icons == set(data["pictures"]) and all(s.startswith("data:image/png;base64,iVBOR")
            for s in data["pictures"].values()), "Missing or malformed construction icons")
    parts = {item["n"]: "HW_" + item["id"] for item in c["items"]}
    def bill(cost):
        return {parts.get(k, c["raw"][k].split("/")[-1].removesuffix("_C") + "_C"
                          if k in c["raw"] else k): n for k, n in cost.items()}
    for site in c["siteKits"]:
        key = site["id"][7:-2]
        no_build = (site["category"] == "Production" or site["source"] in ("Legacy", "Hidden")
                    or key.startswith("VehiclePath_"))
        require(rows[key]["before"] == bill(site["before"])
                and rows[key]["after"] == (None if no_build else bill(site["after"])), f"Stale site: {key}")
    for plant in c["buildings"]:
        key = "HW_" + plant["id"]
        require(rows[key]["after"] == bill(plant["i"]), f"Stale plant: {key}")
    packed = {parts[key]: n for r in c["recipes"] if r["gate"] == "Study07" and r["i"].get("Pallet")
              for key, n in r["i"].items() if key != "Pallet"}
    require(packed == {p["key"]: p["n"] for p in data["freight"]}, "Wrong pallet capacities")


def publish(hashes):
    # Only release files go into this manifest. Other exports can coexist in
    # the same directory without being included in an integrity claim.
    content = "".join(f"{h}  {name}\n" for name, h in sorted(hashes.items()))
    with NamedTemporaryFile("w", encoding="utf-8", newline="\n", dir=DEST, delete=False) as fp:
        tmp = Path(fp.name)
        fp.write(content)
    try:
        tmp.replace(DEST / "SHA256SUMS.txt")
    finally:
        tmp.unlink(missing_ok=True)


def verify_placement(c, runtime):
    for file in ("preview601-stdout.log", "clean601-stdout.log"):
        log = (LOGS/file).read_text(encoding="utf-8-sig",errors="replace")
        contains(file, log, (*runtime[:3], "CL-588266", "SML: 3.12.1", f"Highwater: {VERSION}"))
        require("Fatal error:" not in log and "LogHighwater: Error:" not in log, f"Failed startup: {file}")
        if file.startswith("clean"):
            contains(file, log, (runtime[3],))
            require("HighwaterLab" not in log and "QA previews" not in log, "Test code in clean smoke test")
            continue
        contains(file, log, ("QA preview Recipe_ConstructorMk1_C FGFactoryHologram",
                             "QA previews complete machines=32 belts=73 pipes=41 errors=0"))
        for plant in c["buildings"]:
            _, i, o, p, q = plant["ports"]
            found = re.findall(r"QA preview HWPlace" + re.escape(plant["id"]) + r" (.*)",log)
            require(len(found)==1, "Missing or duplicate preview " + plant["id"])
            contains(plant["id"],found[0],(f"ports={i+o}/{p+q} frames={i+o}/{p+q} arrows={i+o}/{p+q} in={i}/{p} out={o}/{q} hidden=0",))

def main():
    c = read("campaign.json")
    runtime = expected_runtime(c, verify_design(c))
    total = verify_native(c, runtime)
    verify_placement(c, runtime)
    verify_documents(c)
    hashes = {p.name: sha(p) for p in (STEAM, SOURCE, VOICE)}
    launcher = (MOD / "Tools/play.ps1").read_text(encoding="utf-8")
    require("RELEASE_HASH" in launcher and launcher.replace("RELEASE_HASH", hashes[STEAM.name])
            == (DEST / "Play Highwater.ps1").read_text(encoding="utf-8-sig"), "Wrong PowerShell launcher or Steam hash")
    batch = (DEST / "Play Highwater.cmd").read_text(encoding="ascii")
    contains("CMD launcher", batch, ("%~dp0Play Highwater.ps1", "-CheckOnly", "pwsh.exe"))
    for name in ("README.md", "Highwater.html", "Machines.html", "Construction.html", "Play Highwater.ps1", "Play Highwater.cmd"):
        hashes[name] = sha(DEST / name)
    for name in ["Works6.png","Overview6.png","District6.png","Specialties6.png"] + ["Machinery/" + key + ".png" for key in sorted(b["id"] for b in read("campaign.json")["buildings"])]:
        hashes[name] = sha(DEST / name)
    clips = {k: v for k, v in read("audio.json").items() if k.startswith(("Study", "Family"))}
    payload = verify_steam(clips)
    verify_voice(c, clips, payload)
    verify_source()
    # The distribution is the Steam ZIP, without an extracted loose copy.
    # Its entries were verified against the isolated game copy above.
    publish(hashes)
    print(f"Highwater {VERSION}: placement previews and clean startup, {total} baseline batches, "
          f"{len(payload)} Steam files and all three ZIPs verified. {len(hashes)} SHA-256 records written.")


if __name__ == "__main__":
    main()
