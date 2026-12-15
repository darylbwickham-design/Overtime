param([switch]$ReuseGeometry)
$ErrorActionPreference='Stop'
$mod=(Resolve-Path "$PSScriptRoot/..").Path
$artRoot=if($env:HW_ART6){$env:HW_ART6}else{"$mod/../../tmp/HWArt6"}
$raw=(New-Item -ItemType Directory -Path "$artRoot/Raw" -Force).FullName
if(!$ReuseGeometry){
 node --max-old-space-size=6750 "$PSScriptRoot/forge.cjs"
 if($LASTEXITCODE){throw 'Mesh pass failed'}
}
node --max-old-space-size=6750 "$PSScriptRoot/Art/charts33.cjs"
if($LASTEXITCODE){throw 'Sheet mapping failed'}
$sets=(Get-Content -Raw "$mod/Design/coatings.json" | ConvertFrom-Json).sheets.tag
if($sets.Count -ne 96){throw 'Incorrect material count'}
& "$PSScriptRoot/Art/surfaces33.cmd" Grain @sets
if($LASTEXITCODE){throw 'Material pass failed'}
foreach($tag in $sets){
 foreach($end in 'Finish','Normal','Surface'){
  $tex=Get-Item -LiteralPath "$raw/T_HW$tag$end.tga"
  if($tex.Length -ne (2048*2048*3+18)){throw "Incomplete surface $tag$end"}
 }
}
Write-Output '96 sets verified'
