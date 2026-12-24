param([switch]$Core)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$qa="$root/tmp/HWPlay"
$wd="$qa/Engine/Binaries/Win64"
if(Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue){throw 'Game already running'}
$mod="$qa/FactoryGame/Mods/Highwater"
& "$PSScriptRoot/stage-rift.ps1" -Root $root
$dll='FactoryGameSteam-Highwater-Win64-Shipping.dll'
Copy-Item -LiteralPath "$root/tmp/FL3121/Mods/Highwater/Binaries/Win64/$dll" -Destination "$mod/Binaries/Win64/$dll" -Force
$user=(New-Item "$qa/RiftTestUser" -ItemType Directory -Force).FullName
$env:LOCALAPPDATA=$user
$env:APPDATA=$user
$env:USERPROFILE=$user
$arguments=@('-RiftGallery','-NoSteam','-Offline','-NoEOS','-NoMCP','-nosound','-RenderOffScreen','-dx12','-Windowed','-ResX=1440','-ResY=810','-ForceRes','-nosplash','-NoMovie','-unattended','-NoCrashDialog','-NoCrashReports','-NoAnalytics','-NoLoadingScreen','-NoVSync','-stdout','-FullStdOutLogOutput',('-userdir="{0}"' -f $user),('-abslog="{0}/rift.log"' -f $qa),'-ExecCmds="t.MaxFPS 30,open /Game/FactoryGame/Map/GameLevel01/Persistent_Level?sessionName=RiftQA?startloc=GrassFields?skipOnboarding=1"')
if($Core){$arguments+='-CoreGallery'}
$p=Start-Process -FilePath "$wd/FactoryGameSteam-Win64-Shipping.exe" -ArgumentList (@('../../../FactoryGame/FactoryGame.uproject')+$arguments) -WorkingDirectory $wd -PassThru -WindowStyle Hidden -RedirectStandardOutput "$qa/rift-stdout.log" -RedirectStandardError "$qa/rift-err.log"
$p.WaitForExit()
exit $p.ExitCode


