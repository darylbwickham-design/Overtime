# Small self-contained hardware update, separate from the industrial mesh library.
$ErrorActionPreference='Stop'
$original=$env:HW_ART6
try {
 $root=(Resolve-Path "$PSScriptRoot/../../..").Path
 $env:HW_ART6=Join-Path $root 'tmp/OTDrill'
 if(!(Test-Path "$root/tmp/OTRift/palette.json")){throw 'Build the Rift art library first.'}
 foreach($model in @('field-drill','workshop6')){
  node "$PSScriptRoot/Art/$model.cjs"
  if($LASTEXITCODE){throw "Failed to generate $model"}
 }
 & "$PSScriptRoot/cook.ps1" -StockPatch
 py -3 "$PSScriptRoot/pack-rift.py" --drill
 if($LASTEXITCODE){throw 'Invalid workshop content container'}
} finally {
 $env:HW_ART6=$original
}
