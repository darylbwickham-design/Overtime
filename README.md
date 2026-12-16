# Overtime

![Overtime factory clock](Resources/Icon128.png)

**7.0.2 is a broken work in progress. Progression can stall. Use a throwaway save and expect to start over when the overhaul lands.**

[7.0.2 changes](CHANGELOG-702.md) · [Copper works and line balances](COPPER-WORKS.md)

A factory overhaul for Satisfactory. Mine siderite, recover cassiterite from the heavy sand and feed split streams into specialist machines. Overtime adds 32 buildables, 474 production recipes and 63 MAM studies. All five Space Elevator phases have a path that leaves hard drives unspent.

[Mod overview, screenshots and production film](https://lumi-con.com/overtime/) · [Search the works register](https://lumi-con.com/overtime/register.html)

[![Assembly gantry in the Grass Fields](docs/assembly-gantry.jpg)](https://lumi-con.com/overtime/#film)

## Play

Use a **new world** with the default resource layout. The tested platform is Steam on Windows, game build 588266, with Satisfactory Mod Loader 3.12.1. Use a throwaway save. Use the Windows payload in the release ZIP for a manual install into a dedicated mod profile. See the [Satisfactory mod installation guide](https://docs.ficsit.app/satisfactory-modding/latest/ManualInstallDirections.html). Multiplayer and dedicated servers are unverified.

## Two paths out of a siderite seam

A crusher takes four siderite and produces four crushed siderite in four seconds. Classification takes six seconds and turns six siderite into seven crushed siderite and two screenings. Three classifiers feed three air separators and two tin separators. At full speed that line consumes 180 siderite per minute and produces 210 crushed siderite, 50 silica grit and 10 cassiterite. Each separator needs clear space on both output belts.

## Research

Transfer Yard opens the way to Core Library. Core Library, Bearing Works and Machine Diagnostics lead to Gauge Testing. To unlock Recovered Drawings, complete Core Library and Gauge Testing, then spend one hard drive, two bore logs and a drill jig. A jig, a log and a survey stamp now yield three pattern cards. Spend cards alongside the relevant factory products to open Sheet-Metal Works or Instrument Wire.

## Source and build

The internal mod reference remains `Highwater` so that Unreal can resolve the original asset paths and saved class names. The display name is Overtime.

* `Source/Highwater` contains the native module, generated classes and runtime systems.
* `Tools/catalog.cjs` assembles the campaign. `Design/campaign.json` is its generated snapshot. `Tools/codegen.cjs` writes the native class catalogue.
* `Tools/Art` contains the authored procedural geometry, materials and animation tracks. `Tools/forge.cjs`, `Tools/surface-pass.ps1` and `Tools/bake.py` build the game assets.
* `Design/lab7.json` contains the in-game acceptance results for the 7.0.0 campaign.

Set up the CL 588266-compatible Satisfactory mod starter project, the CSS Unreal 5.6 editor, Visual Studio C++ tools, Node.js and Python 3. Supply the game and SDK locally. Set `HW_DOCS` to the installed game's `CommunityResources/Docs/en-US.json`. From the mod source, regenerate with `node Tools/catalog.cjs` and `node Tools/codegen.cjs`. Run `Tools/build.ps1 -Engine <engine-directory> -ProjectRoot <starter-project-directory>` to compile the module. The checked-in generated C++ can also be built directly under the starter project's `Mods/Highwater`.

The art and test scripts preserve the development workspace layout. For an art build, set `HW_ART6` to a scratch directory, generate the raw geometry and surface sheets with `Tools/surface-pass.ps1`, generate the icons with `node Tools/icons33.cjs`, then run `Tools/cook.ps1 -ReuseGeometry -Engine <engine-directory>`. The capture and release scripts include workstation-specific tool locations which must be adapted for a different installation.

## License

MIT applies to the original Overtime code and authored content. Satisfactory, its underlying assets and technology belong to their respective owners. Overtime is an unofficial community project.

