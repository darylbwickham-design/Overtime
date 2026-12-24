# Stage the Rift, motion and workshop paint libraries together.
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$dir="$Root/tmp/HWPlay/FactoryGame/Mods/Highwater/Content/Paks/Windows"
if(Get-Process -Name 'FactoryGame*' -ErrorAction SilentlyContinue){throw 'The test game must be closed.'}
$files=foreach($kind in @('Rift','RiftMotion')){
 $source=if($kind -eq 'Rift'){"$Root/tmp/OTRift"}else{"$Root/tmp/OTDetails/OTRift"}
 $expected=(Get-Content "$source/meshes.json" -Raw|ConvertFrom-Json)
 $inl=if($kind -eq 'Rift'){'RiftParts.inl'}else{'RiftSkin.inl'}
 $rows=Get-Content "$Root/mods/OvertimeDev/Source/Highwater/Private/$inl" -Raw
 $listing=Get-Content "$source/Rift.csv" -Raw
 foreach($asset in $expected){
  if(!$rows.Contains($asset) -or !$listing.Contains($asset)){throw "Unmatched geometry $asset"}
 }
 if($kind -eq 'RiftMotion' -and !$listing.Contains('M_RiftStroke')){throw 'Missing stroke finish'}
 foreach($ext in @('pak','utoc','ucas')){
  Get-Item -LiteralPath "$source/package/Highwater${kind}FactoryGame-Windows.$ext"
 }
}
$kit="$Root/tmp/OTDrill"
$inventory=Get-Content "$kit/Rift.csv" -Raw
foreach($asset in @('M_OutpostPaint','M_OutpostTravel','M_BenchPaint','SM_FieldDrill','SM_GridDrill','I_FieldDrill','I_GridDrill','SM_FieldAuger','SM_BenchPress','SM_BenchFurnace','SM_BenchCrusher')){
 if(!$inventory.Contains($asset)){throw "Missing $asset. Run build-field.ps1"}
}
foreach($ext in @('pak','utoc','ucas')){
 $files+=Get-Item -LiteralPath "$kit/package/HighwaterDrillFactoryGame-Windows.$ext"
}
$radio="$Root/tmp/OvertimeRadio"
$voices=foreach($master in Get-ChildItem -LiteralPath "$PSScriptRoot/../Resources/Voice" -Filter '*.wav' -File){
 $clip=Get-Item -LiteralPath (Join-Path $radio $master.Name)
 if($clip.LastWriteTimeUtc -lt $master.LastWriteTimeUtc){throw "Run Tools/voice-space.py --all for $($master.Name)"}
 $clip
}
foreach($part in $files){Copy-Item -LiteralPath $part.FullName -Destination $dir -Force}
foreach($clip in $voices){Copy-Item -LiteralPath $clip.FullName -Destination "$Root/tmp/HWPlay/FactoryGame/Mods/Highwater/Resources/Voice" -Force}
