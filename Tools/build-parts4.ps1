param([switch]$HD,[switch]$FromStagedMeshes)
$ErrorActionPreference='Stop'
[System.Diagnostics.Process]::GetCurrentProcess().PriorityClass='BelowNormal'
$mod=(Resolve-Path "$PSScriptRoot/..").Path
$work=(Resolve-Path "$mod/../../tmp/OTFinish4").Path
$base="$work/OTProfiles"
$env:HW_ART6=if($HD){"$work/HD/OTProfiles"}else{$base}
$target=$env:HW_ART6
$lib="Mods/Highwater/Content/Works"
$meshes=Get-ChildItem "$target/Raw/SM_*.json"
if($meshes.Count -ne 522 -or (Get-ChildItem "$target/Raw/I_*.png").Count -ne 522){throw 'Missing part sources'}
$env:OT_BAKE_STAGE=''
if(!$FromStagedMeshes){
 & "$PSScriptRoot/cook.ps1" -StockPatch -ReuseGeometry *> "$target/build-report.txt"
}elseif($HD){
 $src="$base/$lib"
 if((Get-ChildItem "$src/SM_*.uasset").Count -ne 522){throw 'Incomplete source mesh bake'}
 foreach($m in $meshes){
  $file="$src/$($m.BaseName).uasset"
  if((Get-Item $file).LastWriteTimeUtc -lt (Get-Item "$base/Raw/$($m.Name)").LastWriteTimeUtc){throw "Outdated $file"}
  if((Get-FileHash $m.FullName).Hash -ne (Get-FileHash "$base/Raw/$($m.Name)").Hash){throw "Mismatched geometry $file"}
  Copy-Item -LiteralPath $file -Destination "$target/$lib" -Force
 }
 if((Get-ChildItem "$target/$lib/I_*.uasset").Count -ne 522){throw 'Incomplete HD icon bake'}
 $dirty=@(Get-ChildItem "$target/Raw/I_*.png"|Where-Object {$_.LastWriteTimeUtc -gt (Get-Item "$target/$lib/$($_.BaseName).uasset").LastWriteTimeUtc}|ForEach-Object {'SM_'+$_.BaseName.Substring(2)})
 if($dirty.Count){
  $env:OT_BAKE_STAGE='subset-icons'
  & "$PSScriptRoot/cook.ps1" -StockPatch -ReuseGeometry -Meshes ($dirty -join ',') *> "$target/build-report.txt"
 }else{
  & "$PSScriptRoot/cook.ps1" -StockPatch -ReuseGeometry -SkipBake *> "$target/build-report.txt"
 }
}else{
 if((Get-ChildItem "$target/$lib/SM_*.uasset").Count -ne 522){throw 'Incomplete mesh bake'}
 $stale=@($meshes|Where-Object {$_.LastWriteTimeUtc -gt (Get-Item "$target/$lib/$($_.BaseName).uasset").LastWriteTimeUtc})
 $env:OT_BAKE_STAGE=if($stale.Count){'refresh-icons'}else{'icons'}
 Write-Output ("Refreshing "+($stale.BaseName -join ', '))
 & "$PSScriptRoot/cook.ps1" -StockPatch -ReuseGeometry -Meshes ($stale.BaseName -join ',') *> "$target/build-report.txt"
}
if((Get-ChildItem "$target/$lib/*.uasset").Count -ne 1048){throw 'Unexpected asset count'}
py "$PSScriptRoot/pack-profiles.py" *> "$target/pack-report.txt"
if($LASTEXITCODE){Get-Content "$target/pack-report.txt" -Tail 10;throw 'Profile packaging failed'}
Get-Content "$target/pack-report.txt" -Tail 1
