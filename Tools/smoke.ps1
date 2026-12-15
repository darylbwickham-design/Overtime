param([int]$LimitSeconds=155,[switch]$Fixture,[switch]$Reload,[switch]$Transport,[switch]$RadioTest,[switch]$Elevator,[switch]$Rendered,[switch]$Carrier,[switch]$Backhaul,[switch]$Solvent,[switch]$Oil,[switch]$SecondDrive,[switch]$Mine,[switch]$Civil,[switch]$Steam,[switch]$Rope,[switch]$Belts,[switch]$Research,[switch]$Traverse,[switch]$Previews)
$ErrorActionPreference='Stop'
$base=(Resolve-Path "$PSScriptRoot/../../../tmp").Path
$stage=if($SecondDrive){(Resolve-Path -LiteralPath 'D:\HighwaterQA-700\HWPlay').Path}else{(Resolve-Path "$base/HWPlay").Path}
if((Get-Item -LiteralPath $stage).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'The test root must be an independent directory'}
$logs=(Resolve-Path "$base/HWLogs").Path
$profilePath=(New-Item -ItemType Directory -Path "$stage/TestUser" -Force).FullName
$env:LOCALAPPDATA=$profilePath
$env:APPDATA=$profilePath
$env:USERPROFILE=$profilePath
$wd=Join-Path $stage 'Engine/Binaries/Win64'
$program=Join-Path $wd 'FactoryGameSteam-Win64-Shipping.exe'
$logFile="$logs/play.log"
if(!(Test-Path "$stage/FactoryGame/Mods/Highwater/Highwater.uplugin")){throw 'Missing test plugin'}
if((Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue)){throw 'A game is already running'}
Set-Content -Path "$wd/steam_appid.txt" -Value '526870' -Encoding ascii -NoNewline
if((Get-Content -Raw "$wd/steam_appid.txt") -ne '526870'){throw 'Missing Steam development ID'}
Set-Content -Path "$stage/steam_appid.txt" -Value '526870' -Encoding ascii -NoNewline
Set-Content -Path "$stage/FactoryGame/Binaries/Win64/steam_appid.txt" -Value '526870' -Encoding ascii -NoNewline
$arguments=@('-HighwaterCheck','-NoSteam','-Offline','-NoEOS','-NoMCP','-nosound','-NullRHI','-nosplash','-NoMovie','-unattended','-NoCrashDialog','-NoCrashReports','-NoAnalytics','-NoLoadingScreen','-NoVSync','-CoreLimit=4','-stdout','-FullStdOutLogOutput',('-userdir="{0}"' -f $profilePath),('-abslog="{0}"' -f $logFile),'-ExecCmds="t.MaxFPS 20,open /Game/FactoryGame/Map/GameLevel01/Persistent_Level?sessionName=HighwaterQA?startloc=GrassFields?skipOnboarding=1"')
# The time-accelerated flow fixtures advance the world clock twice as fast
# as the factory scheduler on a low-tick server. Allow 40 Hz for these three
# headless cases only. Rendered sessions keep the low 20 fps limit.
if(!$Rendered -and ($Backhaul -or $Oil -or $Solvent)){
 $arguments=@($arguments|ForEach-Object {$_.Replace('t.MaxFPS 20,','t.MaxFPS 40,')})
}
if($Rendered){
 $arguments=@($arguments|Where-Object {$_ -ne '-NullRHI'})+@('-RenderOffScreen','-dx12','-Windowed','-ResX=640','-ResY=360','-ForceRes')
}
$arguments=@('../../../FactoryGame/FactoryGame.uproject')+$arguments
if($Fixture){$arguments+='-HighwaterLab'}
$district=@('Mine','Civil','Rope','Steam','Belts','Research','Traverse','Previews'|Where-Object {$PSBoundParameters[$_]})
if($district.Count){
 if($district.Count -ne 1 -or !$Fixture -or $Reload -or ($Rendered -and !$Rope -and !$Traverse -and !$Previews) -or $Transport -or $Backhaul -or $Solvent -or $Oil -or $RadioTest -or $Carrier){throw 'Infrastructure tests require separate fresh offline fixtures'}
 $arguments+=('-Highwater'+$district[0])
 if($Previews){$arguments+=@('-HighwaterBelts','-NoMultiplayer','-NoSteamClient','-NO_EOS_OVERLAY')}
}
if($Oil){
 if(!$Fixture -or $Reload -or $Rendered -or $Transport -or $Backhaul -or $Solvent -or $RadioTest -or $Carrier){throw 'Oil test requires a fresh isolated fixture'}
 if(!$PSBoundParameters.ContainsKey('LimitSeconds')){$LimitSeconds=210}
 $arguments+='-HighwaterOil'
}
if($Solvent){
 if(!$Fixture -or $Reload -or $Rendered -or $Transport -or $Backhaul){throw 'Requires isolated fixture'}
 if(!$PSBoundParameters.ContainsKey('LimitSeconds')){$LimitSeconds=225}
 $arguments+='-HighwaterSolvent'
}
if($Backhaul){
 if(!$Fixture -or $Transport -or $Reload -or $Carrier){throw 'Backhaul test requires a fresh fixture session'}
 $arguments+='-HighwaterBackhaul'
}
if($Carrier){
 if(!$Fixture -or $Transport -or $Reload){throw 'Carrier test requires a fresh fixture session'}
 $arguments+='-HighwaterCarrier'
}
if($RadioTest){
 if(!$Fixture -or $Transport -or $Reload){throw 'Radio test requires a fresh fixture session'}
 $arguments+='-HighwaterRadioTest'
 if($Elevator){$arguments+='-HighwaterElevator'}
}
if($Transport){
 if(!$Fixture -or $Reload){throw 'Transport requires a fresh fixture session'}
 $arguments+='-HighwaterTransport'
}
if($Reload){
 # Offline headless and rendered sessions can use different SaveGames roots.
 # Copy only the specific regression save inside this disposable game.
 $trialName='HighwaterQA_RoundTrip.sav'
 $oldRoot=Join-Path $wd 'FactoryGame/Saved/SaveGames'
 $newRoot=Join-Path $profilePath 'AppData/Local/FactoryGame/Saved/SaveGames'
 if($Rendered -and (Test-Path -LiteralPath $oldRoot)){
  $current=$stage
  foreach($leaf in 'TestUser','AppData','Local','FactoryGame','Saved','SaveGames'){
   $current=Join-Path $current $leaf
   if(!(Test-Path -LiteralPath $current)){[void][IO.Directory]::CreateDirectory($current)}
   if((Get-Item -LiteralPath $current).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected test profile link'}
  }
  foreach($root in @($oldRoot,$newRoot)){
   $dir=Get-Item -LiteralPath $root
   while($dir.FullName -ne $stage){
    if(!$dir -or ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unexpected test profile'}
    $dir=$dir.Parent
   }
  }
  foreach($slot in Get-ChildItem -Directory -LiteralPath $oldRoot){
   if($slot.Name -notmatch '^[0-9]+$' -or ($slot.Attributes -band [IO.FileAttributes]::ReparsePoint)){continue}
   $newSlot=Join-Path $newRoot $slot.Name
   if(!(Test-Path -LiteralPath $newSlot)){[void][IO.Directory]::CreateDirectory($newSlot)}
   if((Get-Item -LiteralPath $newSlot).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected slot link'}
   $fromTrial=Join-Path $slot.FullName $trialName
   $toTrial=Join-Path $newSlot $trialName
   if(Test-Path -LiteralPath $fromTrial -PathType Leaf){
    if((Get-Item -LiteralPath $fromTrial).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected test file'}
    $replaceTrial=Test-Path -LiteralPath $toTrial -PathType Leaf
    if($replaceTrial){
     $prior=Get-Item -LiteralPath $toTrial
     if($prior.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected rendered test file'}
     if((Get-FileHash -LiteralPath $fromTrial).Hash -eq (Get-FileHash -LiteralPath $toTrial).Hash){continue}
     if($prior.LastWriteTimeUtc -gt (Get-Item -LiteralPath $fromTrial).LastWriteTimeUtc){continue}
     # Preserve the previous disposable test before refreshing a stale profile.
     $backup=Join-Path $logs ("priorQA-{0}.sav" -f [guid]::NewGuid().ToString('N'))
     [IO.File]::Copy($toTrial,$backup,$false)
     if((Get-FileHash -LiteralPath $backup).Hash -ne (Get-FileHash -LiteralPath $toTrial).Hash){throw 'Test backup hash mismatch'}
    }
    [IO.File]::Copy($fromTrial,$toTrial,$replaceTrial)
    if((Get-FileHash -LiteralPath $fromTrial).Hash -ne (Get-FileHash -LiteralPath $toTrial).Hash){throw 'Test save hash mismatch'}
    Write-Output 'Restored QA world to the isolated rendering profile.'
   }
  }
 }
 $arguments=$arguments -replace '\?sessionName=HighwaterQA\?startloc=GrassFields\?skipOnboarding=1','?loadgame=HighwaterQA_RoundTrip'
 if($Fixture){$arguments+='-HighwaterReadback'}
}
$p=Start-Process -FilePath $program -ArgumentList $arguments -WorkingDirectory $wd -PassThru -WindowStyle Hidden -RedirectStandardOutput "$logs/play-stdout.log" -RedirectStandardError "$logs/play-err.log"
try{$p.PriorityClass='Idle';if([Environment]::ProcessorCount -ge 12){$p.ProcessorAffinity=[IntPtr]1360}}catch{}
try{
 for($i=0;$i -lt $LimitSeconds;$i++){
  if($p.WaitForExit(1000)){break}
  if(!$Fixture -and $i -gt 5 -and (Test-Path $logFile) -and (Select-String -Path "$logs/play-stdout.log" -SimpleMatch 'HighwaterCheck retained ' -Quiet)){if(!$p.WaitForExit(4000)){break}}
 }
}finally{
 if(!$p.HasExited){
  if(!$p.CloseMainWindow() -or !$p.WaitForExit(5000)){$p.Kill();$p.WaitForExit()}
  Write-Output 'Stopped isolated test instance at the time limit'
 }
 Write-Output "Process exit $($p.ExitCode)"
}
if(!(Select-String -Path "$logs/play-stdout.log" -SimpleMatch 'HighwaterCheck orders=5 errors=0' -Quiet)){throw 'No passing in-world Highwater check'}
if($Previews){Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/preview700-stdout.log" -Force}
if(!$Fixture -and !$Reload){Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/clean700-stdout.log" -Force}
if($Rendered){
 # CL523335 registers 218 base items with the standalone renderer.
 $campaign=Get-Content -Raw -LiteralPath "$PSScriptRoot/../Design/campaign.json" | ConvertFrom-Json
 $conveyorCount=218+@($campaign.items | Where-Object { !$_.fluid }).Count
 if(!(Select-String -Path "$logs/play-stdout.log" -SimpleMatch "LogConveyorItemSubSystem: Initialized $conveyorCount conveyor items" -Quiet)){throw "Expected $conveyorCount rendered conveyor items in isolated game"}
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/cleanrender.log" -Force
 if(!$Fixture){
  $capture=if($Reload){'clean6reload.log'}else{'clean6newgame.log'}
  Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination (Join-Path $logs $capture) -Force
 }
}
if($Fixture -and $district.Count){
 $name=$district[0].ToLowerInvariant()
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/$name.log" -Force
 if(!(Select-String -LiteralPath "$logs/$name.log" -SimpleMatch "QA $name complete" -Quiet)){throw "Incomplete $name test"}
 if($Previews -and !(Select-String -LiteralPath "$logs/$name.log" -SimpleMatch 'QA previews complete machines=32 belts=73 pipes=41 errors=0' -Quiet)){throw 'Missing or incorrect preview arrows'}
}elseif($Fixture -and $Oil){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/oil.log" -Force
 foreach($tag in @('QA oil connected units=5 pipes=5 crudeL=48000','QA oil complete pellets=')){
  if(!(Select-String -LiteralPath "$logs/oil.log" -SimpleMatch $tag -Quiet)){throw "Incomplete oil flow. Expected $tag"}
 }
}elseif($Fixture -and $Solvent){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/solvent.log" -Force
 if(!(Select-String -LiteralPath "$logs/solvent.log" -SimpleMatch 'QA solvent complete polished=18 coke=5' -Quiet)){throw 'Incomplete circulation'}
}elseif($Fixture -and $Backhaul){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/backhaul.log" -Force
}elseif($Fixture -and $Carrier){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/carrier.log" -Force
}elseif($Fixture -and $RadioTest){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/voice.log" -Force
 $campaign=Get-Content -Raw -LiteralPath "$PSScriptRoot/../Design/campaign.json" | ConvertFrom-Json
 $radio=Get-Content -Raw -LiteralPath "$PSScriptRoot/../Design/radio.json" | ConvertFrom-Json
 $cueCount=@($radio.PSObject.Properties | Where-Object { $_.Name -match '^(Study|Family)' }).Count
 if(!(Select-String -Path "$logs/voice.log" -SimpleMatch "QA radio granted=$($campaign.schematics.Count) queued=$cueCount" -Quiet)){throw 'Check cue routing'}
}elseif($Fixture -and $Transport){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/transport.log" -Force
 if(!(Select-String -Path "$logs/transport.log" -Pattern 'QA transport t=100 beltIron=36 pipeIron=108 ' -Quiet)){throw 'Storage should have received 108 ingots before feed resumes'}
 if(!(Select-String -Path "$logs/transport.log" -Pattern 'QA transport t=140 beltIron=36 pipeIron=114 ' -Quiet)){throw 'Expected all 114 ingots in storage after the second delivery'}
}elseif($Fixture -and $Reload){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/reload.log" -Force
 if(!(Select-String -Path "$logs/reload.log" -SimpleMatch 'QA restored' -Quiet)){throw 'Missing reload result'}
}elseif($Fixture){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/production.log" -Force
 node "$PSScriptRoot/verify-runtime.cjs"
 if($LASTEXITCODE){throw 'Batch verification failed'}
}elseif($Reload){
 Copy-Item -LiteralPath "$logs/play-stdout.log" -Destination "$logs/cleanreload.log" -Force
}
