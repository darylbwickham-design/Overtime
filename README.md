# Overtime Classic 8.2.6 RC8

![Overtime](Resources/Icon128.png)

Build an Outpost, put your first workshops to work and transform the platform into the Rift. Overtime replaces the HUB and Space Elevator progression with its own production chains and research.

[Download the Windows release](https://github.com/darylbwickham-design/Overtime/releases/tag/v8.2.6) · [Installer](#use-the-installer) · [Manual installation](#install-the-mod-manually) · [Mod build](#build-the-mod-from-source) · [Installer build](#build-the-installer-from-source)

**Windows x64 • Steam or Epic • Satisfactory CL 588266 • SML 3.12.1 • Signed prerelease (RC8)**

This is the classic, single-plugin edition. Its folder and internal plugin name are **Highwater**. Start a new save for a first playthrough. You can complete onboarding or skip it to receive the Outpost Kit and workshop training. Back up existing saves separately before testing an update. For a first playthrough or release testing, use a fresh disposable save.

The current distribution is Classic 8.2.6 RC8. The updater and in-game mod list display 8.2.6. RC8 is a public test build; in-game acceptance and existing-save compatibility are not yet confirmed. Disable the standalone CryoPod prototype before installing. [Classic development history and source archive](https://github.com/darylbwickham-design/OvertimeClassic) are maintained separately from this installer and release repository.

## Changes in 8.2.6

- RC8 adds the cryo wake-up and transfer to the starting pod for fresh games with onboarding enabled; the RC7 Pod 03 monitor briefing, separate ADA and display-effects tracks, English captions, landing instructions and final exit are retained.
- RC6 adds 6 dB playback gain to ADA and artefact voices. RC4 through RC7 remain available for rollback; use each ZIP with its matching signature.

- Corrected machine alignment, belt and pipe connections, clearance, housing and moving parts across 78 machine bodies.
- Workshop construction checks and drive reservations; dismantling releases the drive. Compact drills match the selected ore, including chalk, and saved drill recipes register before loading.
- Improved Outpost terrain placement, resource seam appearance, and the deployed Outpost icon.
- Improved ADA onboarding and gameplay dialogue: the Overtime landing announcement replaces the overlapping vanilla congratulations, and the first equipment objective remains available.
- Includes earlier MAM study registration, Outpost dismantling and research fixes.

See the [8.2.6 changelog](https://github.com/darylbwickham-design/OvertimeClassic/blob/3a623c9c7db39a597b47418d1622eb3d19290d4b/CHANGELOG-826.md) for the detailed changes and test boundaries.

### Compatibility and known issues

- **DirectX 12 recommended.** Both RC8 Windows targets are built and signed; the earlier RC4 Steam DX12 candidate was playtested. RC8 gameplay validation is pending. Vulkan can crash or hang on exit, including in a control run with only SML; the cause remains unresolved. Epic runtime and signed-in multiplayer have not yet received equivalent verification.
- Upgrading from an older version can leave a Pioneer inside changed building geometry or old conveyor endpoints out of alignment. Save on clear ground away from machines before updating, use a backup/disposable save for the first load, and retain the previous build if you need to roll back.

## Use the installer

**[Download Overtime Updater 1.1.3](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.6/OvertimeUpdater.exe)** for Windows x64. The same current version 1.1.3 is included alongside 8.2.6. If you have an older updater, download this EXE. **Refresh** checks for compatible mod releases only.

1. Install SML 3.12.1 for your store. Close Satisfactory and Satisfactory Mod Manager (SMM).
2. Run the updater, click **Browse…** and select the game folder containing `Engine` and `FactoryGame`. Click **Check** and confirm the store, path and game version.
3. To keep a separate installation, click **Create second profile** and choose a parent folder outside the original game and its launcher library. The updater creates and selects **Satisfactory - Overtime** there. Allow space for the entire game and its current mods. After copying, choose **Yes** for an optional desktop shortcut to the second profile. Saves are shared. Skip this step to use the original installation.
4. Click **Refresh**, select **8.2.6 | Prerelease**, click **Install selected** or **Update / reinstall**, then confirm the destination. The updater verifies the package signature.
5. Close SMM, open your store client, choose the folder from **Game profile** and click **Launch game**. You can also [create a desktop shortcut](#create-a-desktop-shortcut). Check **Mods → Overtime** for version **8.2.6** before loading a save.

### Manage your installation

Close the game and SMM before changing files. Use **Game profile** to switch installations. Click **Rename** to give the selected profile a name such as Main Game or Overtime. New copies prompt you for a name. The path below the dropdown shows where the game is installed. Renaming a profile leaves the folder and shortcut unchanged. To add a copy made with an older updater, use **Browse…** once and click **Check**. The updater remembers checked folders and the last selection. Switching profiles leaves both folders unchanged. Launch uses the selected folder and its current mods.

- **Update** — Click **Refresh**, choose a version and click **Update / reinstall**. Enable the mod first if disabled.
- **Disable Overtime** moves the mod to `OvertimeBackups\Disabled` in the selected game folder. **Enable Overtime** moves it back without downloading it again.
- **Reuse a download** — The updater caches signed downloads in `OvertimeBackups\Packages`. For an offline install, keep the Windows ZIP and its matching `.zip.sig` together and click **Signed ZIP…**.
- **Restore previous build** switches back to the last plugin backup. Back up your saves separately.

## Install the mod manually

Install SML 3.12.1 first. Close Satisfactory and SMM. Download [Overtime-8.2.6-Windows.zip](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.6/Overtime-8.2.6-Windows.zip) and [SHA256SUMS.txt](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.6/SHA256SUMS.txt). In PowerShell in the download folder run `Get-FileHash .\Overtime-8.2.6-Windows.zip -Algorithm SHA256`. Compare the result with the ZIP entry. Stop if they differ.

### Option 1 — Install in your existing game

Find the Satisfactory folder containing `Engine` and `FactoryGame`. [Install the files](#install-the-files) there and launch through Steam or Epic. SMM may replace manual changes when it syncs that installation.

### Option 2 — Create a separate Overtime installation

1. Check that you have room for a second copy of the entire game. In File Explorer, **copy** the whole Satisfactory folder to a location outside the launcher library, such as `D:\Games\Satisfactory - Overtime`. This copies SML and your current mods too.
2. Open the copy. Confirm that `FactoryGame\Mods\SML\SML.uplugin` is present. Keep SMM pointed at the original folder.
3. [Install the files](#install-the-files) in the **copy**, then [create a desktop shortcut](#create-a-desktop-shortcut). If the copy already has the verified 8.2.6 package installed, go straight to the shortcut.

Both installations can see the same saves. Use a distinct save name for Overtime. Store updates to the original game may leave the copy on an older build.

### Install the files

1. Extract the ZIP into a temporary folder. In your chosen installation, move any existing `FactoryGame\Mods\Highwater` folder outside `Mods` as a backup.
2. Create `FactoryGame\Mods\Highwater` and copy the **contents of the extracted Windows folder** into it. Check the layout below.
3. To undo the install, close the game and SMM, move the new Highwater folder out and put your backup back in its place.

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

### Create a desktop shortcut

1. Open the copied folder. Find the game application beside `Engine` and `FactoryGame`. On Steam this is `FactoryGameSteam.exe`. On Epic look for the FactoryGame application for your store.
2. Right-click the application and choose **Show more options → Send to → Desktop (create shortcut)**. Rename the shortcut **Satisfactory – Overtime**.
3. Right-click the desktop shortcut and open **Properties → Shortcut**. Check that **Target** points to the copy and **Start in** is the copied folder. A Steam target might be `"D:\Games\Satisfactory - Overtime\FactoryGameSteam.exe"`.
4. Open your store client and use the new shortcut. Check **Mods → Overtime** for **8.2.6**. To confirm which installation started, right-click the running game in Task Manager and choose **Open file location**.

## Build the mod from source

Use Windows x64, Visual Studio 2022 with Desktop development with C++, MSVC v143 and Windows SDK, Python 3.12, the Satisfactory **5.6.1-CSS** Unreal fork and a prepared SML 3.12.1 development project for CL 588266. Obtain the engine and game SDK separately from the [Satisfactory modding setup guide](https://docs.ficsit.app/satisfactory-modding/latest/Development/BeginnersGuide/index.html). The SDK project must include its normal SML and Wwise dependencies.

1. Clone the Classic development source and check out the exact RC8 release commit. Use short paths for Unreal.

```powershell
git clone https://github.com/darylbwickham-design/OvertimeClassic.git
Set-Location OvertimeClassic
git checkout 3a623c9c7db39a597b47418d1622eb3d19290d4b
```

2. Use a disposable copy of your SDK containing `FactoryGame.uproject` with no existing `Mods\Highwater`. Set the engine path to the directory containing `Build\BatchFiles\Build.bat`. Choose new paths for the art project and output on each build.

```powershell
py -3.12 .\BuildTools\build.py --engine "D:\UECSS\Engine" --sdk "D:\OT\SDK" --art "D:\OT\Art" --out "D:\OT\Output"
```

3. The script reconstructs and verifies the Rift rig, builds the Steam and Epic Shipping DLLs, cooks the Unreal source assets in a separate content project, then creates the IoStore containers and ZIP. The [build script](https://github.com/darylbwickham-design/OvertimeClassic/blob/3a623c9c7db39a597b47418d1622eb3d19290d4b/BuildTools/build.py) is the current build entry point. The older generators in Tools are optional.
4. Find `Overtime-8.2.6-Windows.zip` in the output folder and follow the manual layout above. Your build is unsigned. The official updater accepts packages signed with the release key.

## Build the installer from source

Use the **.NET 10 SDK** on Windows x64. Run these commands from a separate `v8.2.6` checkout of the [installer repository](https://github.com/darylbwickham-design/Overtime), or extract the [Updater 1.1.3 source bundle](https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.6/OvertimeUpdater-source.zip) and run them from its root (the `Installer` directory is included). The updater application remains 1.1.3; the release's updater checks are current. No Unreal installation is required for the installer.

```powershell
dotnet publish .\Installer\Updater -c Release -o .\dist -p:DebugType=None
dotnet run --project .\Installer\Checks
dotnet run --project .\Installer\Checks -- network
```

Open `dist\OvertimeUpdater.exe`. The first test checks release filtering and rejects a tampered package. The network test queries GitHub. To exercise installation and rollback in a temporary folder, close SMM and the game, place the official ZIP and signature together and run the following with your own paths.

```powershell
dotnet run --project .\Installer\Checks -- "D:\SteamLibrary\steamapps\common\Satisfactory" "D:\Downloads\Overtime-8.2.6-Windows.zip"
```

[Installer source](https://github.com/darylbwickham-design/Overtime/tree/v8.2.6/Installer/Updater) · [Public verification key](https://github.com/darylbwickham-design/Overtime/blob/v8.2.6/Installer/Updater/Release.pub) · [Installer licence](https://github.com/darylbwickham-design/Overtime/blob/v8.2.6/Installer/LICENSE)
