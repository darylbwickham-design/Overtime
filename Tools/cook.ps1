param([switch]$StockPatch,[switch]$FieldPatch,[string]$Meshes='', [switch]$ReuseGeometry,[switch]$SkipBake,[switch]$BakeOnly,[string]$Engine='D:/UECSS87/Engine')
$ErrorActionPreference='Stop'
$mod=(Resolve-Path "$PSScriptRoot/..").Path
$artRoot=if($env:HW_ART6){$env:HW_ART6}else{"$mod/../../tmp/HWArt6"}
$work=(New-Item -ItemType Directory $artRoot -Force).FullName
$logs=if($StockPatch){(New-Item -ItemType Directory "$work/Logs" -Force).FullName}else{(New-Item -ItemType Directory "$mod/../../tmp/HWLogs" -Force).FullName}
$project=Join-Path $work 'FactoryGame.uproject'
foreach($folder in @('Config','Content','Mods/Highwater/Content/Works','Releases/HWBase/Windows')){New-Item -ItemType Directory "$work/$folder" -Force|Out-Null}
Copy-Item -LiteralPath "$PSScriptRoot/DefaultEngine.ini","$PSScriptRoot/DefaultGame.ini" -Destination "$work/Config" -Force
$plugins=@('Highwater','PythonScriptPlugin','GeometryScripting','EditorScriptingUtilities','IKRig')|ForEach-Object {@{Name=$_;Enabled=$true}}
@{FileVersion=3;Plugins=$plugins;EngineAssociation='5.6.1-CSS';DisableEnginePluginsByDefault=$true}|ConvertTo-Json -Depth 4|Set-Content -Encoding ascii -Path $project
@{FileVersion=3;Version=1;FriendlyName='Highwater Art';CanContainContent=$true}|ConvertTo-Json|Set-Content -Encoding ascii -Path "$work/Mods/Highwater/Highwater.uplugin"
if(!$SkipBake -and !$ReuseGeometry -and (Split-Path -Leaf $work) -ne 'OTDrill'){
 & "$PSScriptRoot/surface-pass.ps1"
 if($LASTEXITCODE -ne 0){throw 'Surface pass failed'}
 node "$PSScriptRoot/icons33.cjs"
 if($LASTEXITCODE -ne 0){throw 'Icon pass failed'}
}
$editor=Join-Path $Engine 'Binaries/Win64/UnrealEditor-Cmd.exe'
function Start-HighwaterCommandlet([string]$stage,[string[]]$arguments) {
 $cmdArgs=@("`"$project`"") + $arguments + @("-abslog=`"$logs/$stage.log`"",'-NullRHI','-Unattended','-NoSplash','-nosound','-NoCrashDialog','-NoSourceControl','-NoLiveCoding','-NoAnalytics','-stdout','-NoLogTimes','-NoP4','-NoZenAutoLaunch','-ddc=InstalledNoZenLocalFallback','-CoreLimit=4')
 $child=Start-Process -FilePath $editor -WorkingDirectory $work -ArgumentList $cmdArgs -PassThru -WindowStyle Hidden -RedirectStandardOutput "$logs/$stage-stdout.log" -RedirectStandardError "$logs/$stage-err.log"
 $processHandle=$child.Handle # Keep the process handle alive until ExitCode is read on Windows PowerShell.
 try{$child.PriorityClass='Idle';if([Environment]::ProcessorCount -ge 8){$child.ProcessorAffinity=[IntPtr]1360}}catch{}
 $child.WaitForExit()
 if ($child.ExitCode -ne 0){Get-Content "$logs/$stage-stdout.log" -Tail 26; throw "$stage failed with exit code $($child.ExitCode)"}
}
$baker=if((Split-Path -Leaf $work) -in @('OTRift','OTDrill')){'bake-rift.py'}elseif($StockPatch -and (Split-Path -Leaf $work) -eq 'OTProfiles'){'bake-profiles.py'}elseif($StockPatch){'bake-stock.py'}elseif($FieldPatch){'bake701.py'}else{'bake.py'}
# Allow an inventory bake to overlap the much larger machine pass. Require
# unchanged inputs, editor and output files before reusing the results.
$cacheProfiles=($baker -eq 'bake-profiles.py' -and $ReuseGeometry -and !$Meshes)
if($cacheProfiles){
 $stamp=Join-Path $work 'profile-bake.sha256'
 function Get-ProfileBakeHash {
  $files=@(Get-ChildItem -LiteralPath "$work/Raw","$work/Mods/Highwater/Content/Works" -File | Sort-Object FullName)
  $files+=@(Get-Item -LiteralPath "$PSScriptRoot/bake.py","$PSScriptRoot/$baker","$mod/Design/profile-lod.json","$work/Config/DefaultEngine.ini","$work/Config/DefaultGame.ini",$editor)
  $lines=foreach($file in $files){"$($file.FullName) $((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash)"}
  return ($lines -join [Environment]::NewLine)
 }
 if(!$SkipBake -and !$BakeOnly -and (Test-Path -LiteralPath $stamp) -and ([IO.File]::ReadAllText($stamp) -ceq (Get-ProfileBakeHash))){
  Write-Output 'Verified cached inventory bake'
  $SkipBake=$true
 }
}
if((Split-Path -Leaf $work) -eq 'OTLance'){$baker='bake-lance.py'}
if(!$SkipBake){
 $oldMeshes=$env:HIGHWATER_REBAKE
 try {
  $env:HIGHWATER_REBAKE=$Meshes
  Start-HighwaterCommandlet 'bake' @('-run=pythonscript',"-script=`"$mod/Tools/$baker`"")
 } finally {$env:HIGHWATER_REBAKE=$oldMeshes}
 if(!(Select-String -Path "$logs/bake.log" -SimpleMatch 'HIGHWATER ART COMPLETE' -Quiet)){throw 'Missing completion marker'}
}
if($cacheProfiles -and !$SkipBake){
 $profileFiles=Get-ChildItem -LiteralPath "$work/Mods/Highwater/Content/Works" -Filter '*.uasset'
 if($profileFiles.Count -ne (1+(Get-ChildItem -LiteralPath "$work/Raw" -File).Count+[int](Test-Path -LiteralPath "$work/early-pass.json")+4*[int](Test-Path -LiteralPath "$work/Raw/SM_Port5Lining.json"))){throw 'Incomplete profile bake'}
 [IO.File]::WriteAllText($stamp,(Get-ProfileBakeHash))
}
if($BakeOnly){return}
Start-HighwaterCommandlet 'cook' @('-run=Cook','-legacyiterative','-TargetPlatform=Windows','-CookSkipRequests',"-CookDir=`"$work/Mods/Highwater/Content/Works`"",'-SkipCookingEditorContent','-AllowUncookedAssetReferences','-fileopenlog','-DLCName=Highwater','-BasedOnReleaseVersion=HWBase')
(Get-ChildItem "$work/Mods/Highwater/Saved/Cooked/Windows/FactoryGame/Mods/Highwater/Content/Works/*.uasset").Count


