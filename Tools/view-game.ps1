param([ValidateSet("Test","Pairs","Film","Walk","Work","Parts","Belts")][string]$Mode="Test",[int]$First=4,[int]$Last=4,[int]$Width=1440,[int]$Seconds=6,[int]$Limit=240,[string]$Run="Check",[switch]$Dx11,[switch]$NoDelegate,[switch]$HoldForward,[switch]$Detail)
$ErrorActionPreference='Stop'
if($Mode -eq 'Work'){
 if($Detail -and !$PSBoundParameters.ContainsKey('First')){$First=2}
 if(!$Detail -and !$PSBoundParameters.ContainsKey('First')){$First=0}
 if(!$PSBoundParameters.ContainsKey('Last')){$Last=16}
 if(!$PSBoundParameters.ContainsKey('Seconds')){$Seconds=0}
 if(!$PSBoundParameters.ContainsKey('Limit')){$Limit=600}
 if($Last -gt 16){throw 'Work mode covers production machines 0 through 16'}
}
if($Run -notmatch '^[A-Za-z0-9_-]+$' -or $Width -lt 640 -or $Width -gt 2160 -or $First -lt 0 -or $Last -gt 18 -or $Last -lt $First){throw 'Invalid test parameters'}
$compact=$Mode -eq 'Work' -and $Width -eq 1920
if($compact){. "$PSScriptRoot/frame-store.ps1"}
$base=(Resolve-Path "$PSScriptRoot/../../../tmp").Path
$stage=(Resolve-Path "$base/HWPlay").Path
if((Get-Item -LiteralPath $stage).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Test copy must be independent'}
$logs=(Resolve-Path "$base/HWLogs").Path
$profilePath=(New-Item -ItemType Directory -Path "$stage/TestUser" -Force).FullName
$env:LOCALAPPDATA=$profilePath
$env:APPDATA=$profilePath
$env:USERPROFILE=$profilePath
$wd=Join-Path $stage 'Engine/Binaries/Win64'
$program=Join-Path $wd 'FactoryGameSteam-Win64-Shipping.exe'
$logFile="$logs/$Run.log"
$frames=Join-Path $stage "Frames/$Run"
if((Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue)){throw 'A game is already running'}
if(Test-Path -LiteralPath $frames){throw 'Choose a new test name to preserve the existing frames'}
# Check the IoStore index, which includes the chunk identities. A previous
# offscreen pass can still have the old art mounted while a revision cooks.
$toc='HighwaterFactoryGame-Windows.utoc'
$current=Join-Path $base "HWArt4/package/$toc"
$mounted=Join-Path $stage "FactoryGame/Mods/Highwater/Content/Paks/Windows/$toc"
if((Test-Path -LiteralPath $current) -and (Get-FileHash -LiteralPath $current).Hash -ne (Get-FileHash -LiteralPath $mounted).Hash){
 throw 'Stage the current Highwater content in the test world before recording another take.'
}
$cameraFile="$logs/HWViewTest.dll"
$camera=[Text.Encoding]::Unicode.GetString([IO.File]::ReadAllBytes($cameraFile))
if($Detail -and ($Mode -ne 'Work' -or !$camera.Contains('HWDetail'))){throw 'Detail shots require Work mode and an updated camera fixture.'}
if(!$camera.Contains('HWViewLab') -or ($Mode -eq 'Work' -and !$camera.Contains('QA film work'))){
 throw 'Camera module missing. Set HW_VIEWLAB=work, build with -Fixture, then copy the test DLL to HWLogs/HWViewTest.dll.'
}
New-Item -ItemType Directory -Path $frames -Force|Out-Null
Copy-Item -LiteralPath $cameraFile -Destination "$stage/FactoryGame/Mods/Highwater/Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll" -Force
foreach($folder in @($wd,$stage,"$stage/FactoryGame/Binaries/Win64")){Set-Content -LiteralPath "$folder/steam_appid.txt" -Value '526870' -Encoding ascii -NoNewline}
$height=[int]($Width*9/16)
$arguments=@('../../../FactoryGame/FactoryGame.uproject','-HighwaterCheck','-HighwaterLab','-HWViewLab',"-HW$Mode","-HWRun=$Run","-HWFirst=$First","-HWLast=$Last","-HWSeconds=$Seconds",'-NoSteam','-Offline','-NoEOS','-NoMCP','-nosound','-RenderOffScreen','-Windowed',"-ResX=$Width","-ResY=$height",'-ForceRes','-nosplash','-NoMovie','-Unattended','-NoCrashDialog','-NoCrashReports','-NoAnalytics','-NoLoadingScreen','-NoVSync','-CoreLimit=6','-stdout','-FullStdOutLogOutput',('-userdir="{0}"' -f $profilePath),('-abslog="{0}"' -f $logFile),'-ExecCmds="t.MaxFPS 40,t.IdleWhenNotForeground 0,r.HDR.EnableHDROutput 0,r.ScreenshotDelegate 1,r.MotionBlurQuality 0,r.ScreenPercentage 100,open /Game/FactoryGame/Map/GameLevel01/Persistent_Level?sessionName=HighwaterQA?startloc=GrassFields?skipOnboarding=1"')
if($Mode -eq 'Walk'){$arguments+='-HighwaterWalk'}
if($Detail){$arguments+='-HWDetail'}
if($HoldForward){$arguments+='-HWHoldForward'}
if($Dx11){$arguments+='-dx11'}else{$arguments+='-dx12'}
if($NoDelegate){$arguments+='-HWDirect'}
$p=Start-Process -FilePath $program -ArgumentList $arguments -WorkingDirectory $wd -PassThru -WindowStyle Hidden -RedirectStandardOutput "$logs/$Run-stdout.log" -RedirectStandardError "$logs/$Run-err.log"
try{
 try{$p.PriorityClass='BelowNormal'}catch{}
 if($compact){
  $until=(Get-Date).AddSeconds($Limit)
  while(!$p.WaitForExit(1700) -and (Get-Date) -lt $until){
   Save-HighwaterFrames $frames "$logs/$Run-stdout.log" $false
  }
 }elseif(!$p.WaitForExit(1000*$Limit)){Write-Output "Timed out after $Limit s"}
}finally{
 if(!$p.HasExited){$p.Kill();$p.WaitForExit()}
 Write-Output "Isolated game exit $($p.ExitCode)"
}
Select-String -Path "$logs/$Run-stdout.log" -Pattern 'QA film|QA walk total|Fatal error|Assertion failed|LogHighwater: Error'|Select-Object -Last 6|ForEach-Object {$_.Line}
if(!(Select-String -Path "$logs/$Run-stdout.log" -SimpleMatch 'QA film complete' -Quiet)){throw 'No camera completion marker'}
if($compact){Save-HighwaterFrames $frames "$logs/$Run-stdout.log" $true}
