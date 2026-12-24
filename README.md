# Overtime 8.2.5

![Overtime](Resources/Icon128.png)

Build an Outpost, put your first workshops to work and transform the platform into the Rift. Overtime replaces the HUB and Space Elevator progression with its own production chains and research.

[Download the Windows release](https://github.com/darylbwickham-design/Overtime/releases/tag/v8.2.5) · [Installer](#use-the-installer) · [Manual installation](#install-the-mod-manually) · [Mod build](#build-the-mod-from-source) · [Installer build](#build-the-installer-from-source)

**Windows x64 • Steam or Epic • Satisfactory CL 588266 • SML 3.12.1**

This is the classic, single-plugin edition. Its folder and internal plugin name are **Highwater**. Start a new save for a first playthrough. You can complete onboarding or skip it to receive the Outpost Kit and workshop training. Back up existing saves separately before testing an update.

## Changes in 8.2.5

- MAM studies stay registered while prerequisites are outstanding. Study descriptions list the research and milestones required to proceed.
- Dismantling the Outpost clears its separate Rift display and moving parts.
- Includes the 8.2.2 research artwork and tree checks, plus DirectX and Vulkan shader support.

## Use the installer

1. Install SML 3.12.1 for your store. Close Satisfactory and Satisfactory Mod Manager (SMM).
2. Download [OvertimeUpdater.exe](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.5/OvertimeUpdater.exe). This standalone Windows app includes its own .NET runtime. Existing updater users can click **Refresh**.
3. Open the updater. Click **Browse…** and select the Satisfactory installation folder containing both `Engine` and `FactoryGame`. Click **Check** and verify the displayed store, build and installed version.
4. Select **8.2.5** in the release list. Click **Download & install** and confirm the location. The updater verifies the package signature before installing.
5. After the success message, launch directly from Steam or Epic. Check **Mods → Overtime** for the version. SMM may replace a manual installation when syncing a profile.

For an offline install, put the Windows ZIP and its matching `.zip.sig` in the same directory and select **Signed ZIP**. To roll back, close the game and SMM and click **Restore previous build**. Backups are under `OvertimeBackups` in the game folder. They contain the previous plugin, not your saves.

## Install the mod manually

1. Install SML 3.12.1 and close the game and SMM. Download [Overtime-8.2.5-Windows.zip](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.5/Overtime-8.2.5-Windows.zip) and [SHA256SUMS.txt](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.5/SHA256SUMS.txt). GitHub's **Source code** downloads are for developers.
2. In PowerShell in the download folder run `Get-FileHash .\Overtime-8.2.5-Windows.zip -Algorithm SHA256`. Compare the result with the ZIP entry in the checksums file. Stop if they differ.
3. Extract the ZIP to a temporary folder. Move any existing `FactoryGame\Mods\Highwater` folder outside `Mods` as a backup. Leave SML and unrelated mods in place.
4. Create `FactoryGame\Mods\Highwater` and copy the **contents of Windows** into it. Check the layout below. An extra `Windows` directory prevents discovery.
5. Launch from Steam or Epic. To undo, close the game, move the new Highwater folder out and put your backup back in its place.

```text
Satisfactory/
  FactoryGame/Mods/
    SML/
    Highwater/
      Highwater.uplugin
      Binaries/Win64/
      Content/Paks/Windows/
      Resources/
```

## Build the mod from source

Use Windows x64, Visual Studio 2022 with Desktop development with C++, MSVC v143 and Windows SDK, Python 3.12, the Satisfactory **5.6.1-CSS** Unreal fork and a prepared SML 3.12.1 development project for CL 588266. Obtain the engine and game SDK separately from the [Satisfactory modding setup guide](https://docs.ficsit.app/satisfactory-modding/latest/Development/BeginnersGuide/index.html). The SDK project must include its normal SML and Wwise dependencies.

1. Clone the release and open PowerShell in the checkout. Use short paths for Unreal.

```powershell
git clone --branch v8.2.5 https://github.com/darylbwickham-design/Overtime.git
Set-Location Overtime
```

2. Use a disposable copy of your SDK containing `FactoryGame.uproject` with no existing `Mods\Highwater`. Set the engine path to the directory containing `Build\BatchFiles\Build.bat`. Choose new paths for the art project and output on each build.

```powershell
py -3.12 .\BuildTools\build.py --engine "D:\UECSS\Engine" --sdk "D:\OT\SDK" --art "D:\OT\Art" --out "D:\OT\Output"
```

3. The script reconstructs and verifies the Rift rig, builds the Steam and Epic Shipping DLLs, cooks the Unreal source assets in a separate content project, then creates the IoStore containers and ZIP. The [build script](BuildTools/build.py) is the current build entry point. The older generators in Tools are optional.
4. Find `Overtime-8.2.5-Windows.zip` in the output folder and follow the manual layout above. Your build is unsigned. The official updater accepts packages signed with the release key.

## Build the installer from source

Use the **.NET 10 SDK** on Windows x64. Run these commands from the repository root. No Unreal installation is required for the installer.

```powershell
dotnet publish .\Installer\Updater -c Release -o .\dist -p:DebugType=None
dotnet run --project .\Installer\Checks
dotnet run --project .\Installer\Checks -- network
```

Open `dist\OvertimeUpdater.exe`. The first test checks release filtering and rejects a tampered package. The network test queries GitHub. To exercise installation and rollback in a temporary folder, close SMM and the game, place the official ZIP and signature together and run the following with your own paths.

```powershell
dotnet run --project .\Installer\Checks -- "D:\SteamLibrary\steamapps\common\Satisfactory" "D:\Downloads\Overtime-8.2.5-Windows.zip"
```

[Installer source](Installer/Updater) · [Public verification key](Installer/Updater/Release.pub) · [Installer licence](Installer/LICENSE)
