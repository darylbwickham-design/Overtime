# Disposable local Steam preview. Page Up/Down for tiers, Insert to replay,
# Home for the base deck and End for the HUB cassette sequence.
param([switch]$DeskCheck,[switch]$ForgeCheck,[switch]$GuidedCheck)
if($ForgeCheck -or $GuidedCheck){$DeskCheck=$true}
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$qa="$root/tmp/HWPlay"
$wd="$qa/Engine/Binaries/Win64"
if(Get-Process -Name 'FactoryGame*' -ErrorAction SilentlyContinue){throw 'Game already running'}
$mod="$qa/FactoryGame/Mods/Highwater"
& "$PSScriptRoot/stage-rift.ps1" -Root $root
$dll='FactoryGameSteam-Highwater-Win64-Shipping.dll'
Copy-Item -LiteralPath "$root/tmp/FL3121/Mods/Highwater/Binaries/Win64/$dll" -Destination "$mod/Binaries/Win64/$dll" -Force
$user=(New-Item "$qa/RiftWalkUser" -ItemType Directory -Force).FullName
$log="$qa/walk-$(Get-Date -Format yyyyMMdd-HHmmss).log"
$arguments=@('../../../FactoryGame/FactoryGame.uproject','-RiftWalk','-NoSteam','-Offline','-NoEOS','-NoMCP','-dx12','-Windowed','-ResX=1600','-ResY=900','-nosplash','-NoMovie','-NoAnalytics',('-userdir="{0}"' -f $user),('-abslog="{0}"' -f $log),'-ExecCmds="open /Game/FactoryGame/Map/GameLevel01/Persistent_Level?sessionName=RiftWalk?startloc=GrassFields?skipOnboarding=1"')
$style='Normal'
if($DeskCheck){
 $style='Hidden'
 if($GuidedCheck){
  $arguments=$arguments -replace '\?skipOnboarding=1',''
  $arguments+='-RiftGuidedCheck'
 }
 if($ForgeCheck){$arguments+='-RiftForgeCheck'}
 $arguments+=@('-RenderOffScreen','-RiftDeskCheck','-NoCrashDialog','-NoCrashReports','-unattended','-nosound','-NoVSync')
}
$saved=@($env:LOCALAPPDATA,$env:APPDATA,$env:USERPROFILE)
try {
 $env:LOCALAPPDATA=$user
 $env:APPDATA=$user
 $env:USERPROFILE=$user
 $game=Start-Process -FilePath "$wd/FactoryGameSteam-Win64-Shipping.exe" -ArgumentList $arguments -WorkingDirectory $wd -PassThru -WindowStyle $style
 Write-Output "Rift walk PID $($game.Id) $log"
 if($DeskCheck){
  if(!$game.WaitForExit(150000)){throw "Timed out waiting for both screens"}
  Select-String -Path $log -Pattern 'Outpost registered|Outpost opened|RiftDeskCheck Rift|RiftDeskCheck .*stack|Fatal error|No native terminal|Assertion failed' | ForEach-Object { $_.Line }
  if($game.ExitCode -or @(Select-String -Path $log -Pattern 'RiftDeskCheck .*stack [1-9]').Count -ne 2){throw 'Terminal check failed'}
  if(!(Select-String -Path $log -Pattern 'RiftDeskCheck Rift offered=1 selectable=1 costs=5 feed=3')){throw 'Starter order unavailable or wrong commissioning costs'}
  if(!$ForgeCheck -and !(Select-String -Path $log -Pattern 'RiftDeskCheck elevator before=0 after=1 story=1 hardware=1')){throw 'Rift commissioning credit failed'}
  if($GuidedCheck -and !(Select-String -Path $log -Pattern 'guided initial=0 delivered=6')){throw 'Tutorial grants failed'}
  if(Select-String -Path $log -Pattern 'Vanilla check failed'){throw 'Recipe verification failed'}
  if(@(Select-String -Path $log -Pattern 'Outpost burner [12] .*ready=1').Count -lt 2){throw 'Missing generator fuel or grid socket'}
  if($ForgeCheck -and (!(Select-String -Path $log -Pattern 'Outpost fabrication emitters ready') -or @(Select-String -Path $log -Pattern 'RiftForge shot').Count -ne 15)){throw 'Incomplete fabrication check'}
 }
} finally {
 $env:LOCALAPPDATA,$env:APPDATA,$env:USERPROFILE=$saved
}
