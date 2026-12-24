# Build or reopen a standalone Unreal preview. Does not read or change installed mods.
param([string]$Engine='D:/UECSS87/Engine',[switch]$Rebuild,[switch]$Review,[switch]$Launch,[switch]$StageOnly,[switch]$Films,[string]$StagePath)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot/../../../../..").Path
$stage=Join-Path $root 'tmp/RiftQC/Lance'
if($StagePath){
 if($Rebuild){throw 'Use the default working directory for motion export'}
 $stage=(Resolve-Path -LiteralPath $StagePath).Path
}
$dest=Join-Path $root 'output/Overtime-Dev/Rift-Studies/Lance V'
$project=Join-Path $stage 'Lance.uproject'
$editor=Join-Path $Engine 'Binaries/Win64/UnrealEditor.exe'
$usual=@('-NoSplash','-NoSound','-NoCrashDialog','-NoSourceControl','-NoLiveCoding','-NoAnalytics','-NoP4','-NoZenAutoLaunch','-ddc=InstalledNoZenLocalFallback','-CoreLimit=8')
function Invoke-LanceRender([string]$Name,[string[]]$Arguments){
 $exe=Join-Path $Engine 'Binaries/Win64/UnrealEditor-Cmd.exe'
 $options=@(('"' + $project + '"'))+$Arguments+$usual+@('-unattended','-stdout',('-abslog="'+$stage+'/'+$Name+'.log"'))
 $child=Start-Process -WindowStyle Hidden -FilePath $exe -WorkingDirectory $stage -ArgumentList $options -PassThru -RedirectStandardOutput "$stage/$Name.txt" -RedirectStandardError "$stage/$Name-errors.txt"
 $handle=$child.Handle
 $child.WaitForExit()
 if($child.ExitCode -ne 0){throw "Review $Name.log for Unreal errors"}
}
if($Rebuild){
 New-Item -ItemType Directory -Path $stage -Force|Out-Null
 Copy-Item -Path "$PSScriptRoot/ue/*" -Recurse -Force -Destination $stage
 & (Join-Path $Engine 'Build/BatchFiles/Build.bat') LanceEditor Win64 Development "-Project=$project" -NoHotReloadFromIDE -NoHotReload -NoUBA -MaxParallelActions=5
 if($LASTEXITCODE){throw 'Editor compilation failed'}
 & node --max-old-space-size=5200 "$PSScriptRoot/unreal.cjs"
 if($LASTEXITCODE){throw 'Motion export failed'}
 & node "$PSScriptRoot/check-receiver.cjs"
 if($LASTEXITCODE){throw 'Receiver clearance check failed'}
 & node "$PSScriptRoot/test-unreal.cjs"
 if($LASTEXITCODE){throw 'Motion check failed'}
 & node "$PSScriptRoot/check-orbit.cjs"
 if($LASTEXITCODE){throw 'Mercer Sphere clearance check failed'}
 Invoke-LanceRender 'materials' @('-run=pythonscript',('-script="'+$stage+'/materials.py"'),'-NullRHI')
}
if($Review){
 Invoke-LanceRender 'render' @('-game','-RenderOffscreen','-windowed','-dx11','-ForceRes','-ResX=1500','-ResY=954','-LanceReview')
}
if($Films){
 $offline=@('-game','-RenderOffscreen','-windowed','-dx11','-ForceRes','-NoScreenMessages','-ResX=1600','-ResY=1000','-LanceFilm')
 Invoke-LanceRender 'reel' ($offline+@('-Reel'))
 Invoke-LanceRender 'motion' ($offline+@('-Mechanisms'))
 Invoke-LanceRender 'feature' ($offline+@('-Original'))
}
if($Launch -or $Rebuild -or $StageOnly -or $Films){
 New-Item -ItemType Directory -Path "$dest/Binaries/Win64","$dest/Content","$dest/Config" -Force | Out-Null
 Copy-Item -LiteralPath "$stage/Lance.uproject","$stage/Config","$stage/Source","$stage/Content","$stage/materials.py","$stage/shots.txt","$stage/Controls.md" -Destination $dest -Recurse -Force
 Copy-Item -LiteralPath "$stage/Binaries/Win64/UnrealEditor-Lance.dll","$stage/Binaries/Win64/UnrealEditor.modules","$stage/Binaries/Win64/LanceEditor.target" -Destination "$dest/Binaries/Win64" -Force
 if($Films){
  Copy-Item -LiteralPath "$stage/Saved/Lance.mp4","$stage/Saved/Lance-Cut.mp4","$stage/Saved/Lance-Motion.mp4" -Destination $dest -Force
 }
 $argsList=@(('"'+$dest+'\Lance.uproject"'),'-game','-dx11','-windowed','-ForceRes','-ResX=1500','-ResY=954')+$usual
 $link=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $dest 'Open Lance.lnk'))
 $link.TargetPath=$editor
 $link.Arguments=$argsList -join ' '
 $link.WorkingDirectory=$dest
 $link.Description='Overtime | Lance | Interactive Unreal preview'
 $link.Save()
 if($Launch){
  $child=Start-Process -FilePath $editor -WorkingDirectory $dest -ArgumentList $argsList -PassThru
  Write-Output "Lance preview PID $($child.Id)"
 }
}
