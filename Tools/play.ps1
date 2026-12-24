# Start a single Highwater session on this PC. Keep normal Steam profile and sound.
param([switch]$CheckOnly)
$ErrorActionPreference='Stop'
$game='D:\Program Files\steam\steamapps\common\Satisfactory'
$steam='D:\Program Files\steam\steam.exe'
$mods=Join-Path $game 'FactoryGame\Mods'
$parking=Join-Path $game 'Highwater-7.0.0-session'
$live=Join-Path $mods 'Highwater'
$rest=Join-Path $parking 'Highwater'
$release=Join-Path $PSScriptRoot 'Highwater-7.0.0-Steam-Win64.zip'
$expected='RELEASE_HASH'
function Test-PlainFolder([string]$Folder){
 $d=Get-Item -LiteralPath $Folder
 if(!$d.PSIsContainer -or $d.FullName -ne $Folder -or ($d.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw "Unexpected folder $Folder"}
}
function Test-HighwaterPackage([string]$Path){
 Test-PlainFolder $Path
 if(Get-ChildItem -LiteralPath $Path -Force -Recurse -Attributes ReparsePoint){throw "Links in $Path"}
 $files=@(Get-ChildItem -LiteralPath $Path -Force -Recurse -File)
 if($files.Count -ne $checks.Count){throw "File count mismatch. Left $Path in place."}
 foreach($f in $files){
  $k=$f.FullName.Substring($Path.Length+1)
  if($checks[$k] -ne (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash){throw "Changed file $k. Left $Path in place."}
 }
}
function Get-HighwaterSession {
 Get-Process -Name 'FactoryGameSteam-Win64-Shipping' -ErrorAction SilentlyContinue | Where-Object {$_.Path -eq "$game\Engine\Binaries\Win64\FactoryGameSteam-Win64-Shipping.exe"}
}
$build=(Get-Content -LiteralPath "$game\FactoryGame\Binaries\Win64\FactoryGameSteam-Win64-Shipping.modules" -Raw | ConvertFrom-Json).BuildId
if($build -ne '588266'){throw "Highwater 7.0.0 requires Steam CL588266. Found $build."}
if(!(Test-Path -LiteralPath $steam -PathType Leaf)){throw 'This launcher is configured for the local Steam installation.'}
foreach($p in @($game,"$game\FactoryGame",$mods)){Test-PlainFolder $p}
if((Get-Content -LiteralPath "$mods\SML\SML.uplugin" -Raw|ConvertFrom-Json).SemVersion -ne '3.12.1'){throw 'Expected SML 3.12.1.'}
if((Get-FileHash -LiteralPath $release -Algorithm SHA256).Hash -ne $expected){throw 'Use the original 7.0.0 Steam ZIP beside this launcher.'}
if(!$CheckOnly -and (Test-Path -LiteralPath $live)){throw 'Highwater is already installed. Close the game and wait for the previous launcher to finish.'}
$enabled=@(Get-ChildItem -LiteralPath $mods -Recurse -File -Filter '*.uplugin'|ForEach-Object {$_.BaseName}|Where-Object {$_ -ne 'SML' -and !($CheckOnly -and $_ -eq 'Highwater')})
foreach($item in $enabled){if($item -notin @('InfiniteZoop','TracktorLeaguePlus','LivestreamIntegration')){throw "Unexpected mod $item. Select an SML-only profile first."}}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead($release)
$checks=@{}
try{
 foreach($part in $archive.Entries){
  if(!$part.FullName.StartsWith('Highwater/') -or $part.FullName.Contains('..')){throw 'Unexpected archive layout.'}
  $st=$part.Open()
  try{$checks[$part.FullName.Substring(10).Replace('/','\')]=(Get-FileHash -InputStream $st -Algorithm SHA256).Hash}finally{$st.Dispose()}
 }
}finally{$archive.Dispose()}
if($checks.Count -ne 26 -or !$checks.ContainsKey('Highwater.uplugin')){throw 'Incomplete ZIP.'}
if(Test-Path -LiteralPath $parking){Test-PlainFolder $parking}
if(Test-Path -LiteralPath $rest){Test-HighwaterPackage $rest}
if($CheckOnly){
 $loose=Join-Path $PSScriptRoot 'Highwater'
 if(Test-Path -LiteralPath $loose){Test-HighwaterPackage $loose}
 Write-Output 'Launcher check passed. No installation or game launch.'
 return
}
if(!(Get-Process -Name steam -ErrorAction SilentlyContinue)){throw 'Open Steam first.'}
if(Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue){throw 'Close Satisfactory before launching.'}
if(!(Test-Path -LiteralPath $parking)){New-Item -ItemType Directory -Path $parking|Out-Null}
if(!(Test-Path -LiteralPath $rest)){Expand-Archive -LiteralPath $release -DestinationPath $parking}
Test-HighwaterPackage $rest
$argsList=@('-applaunch','526870','-nosplash','-NoStartupMovies')
if($enabled.Count){$argsList+=('-DisablePlugins='+($enabled -join ','))}
if(Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue){throw 'A different session has just started.'}
[IO.Directory]::Move($rest,$live)
try{
 Write-Host 'Highwater 7.0.0  /  New worlds only. Keep Highwater 6 saves on 6.0.1. Leave this window open until Satisfactory closes.'
 Start-Process -FilePath $steam -ArgumentList $argsList -WindowStyle Hidden
 $until=(Get-Date).AddMinutes(6)
 do{Start-Sleep -Seconds 1;$session=Get-HighwaterSession}while(!$session -and (Get-Date) -lt $until)
 if(!$session){throw 'Steam did not launch Satisfactory.'}
 do{
  foreach($g in $session){$g.WaitForExit()}
  Start-Sleep -Seconds 3
  $session=Get-HighwaterSession
 }while($session)
}finally{
 if((Test-Path -LiteralPath $live) -and !(Test-Path -LiteralPath $rest) -and !(Get-Process -Name 'FactoryGameSteam*' -ErrorAction SilentlyContinue)){
  foreach($p in @($game,"$game\FactoryGame",$mods,$parking)){Test-PlainFolder $p}
  Test-HighwaterPackage $live
  [IO.Directory]::Move($live,$rest)
  Write-Host 'Highwater is parked. The regular Steam profile is available again.'
 }
}
