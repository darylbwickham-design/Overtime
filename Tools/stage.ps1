param([Parameter(Mandatory=$true)][string]$Game,[switch]$SecondDrive)
$ErrorActionPreference='Stop'
$from=(Resolve-Path -LiteralPath $Game).Path
if(!(Test-Path -LiteralPath "$from/Engine/Binaries/Win64/FactoryGameSteam-Win64-Shipping.exe")){throw 'Specify the Steam game root.'}
$info=Get-Content -LiteralPath "$from/FactoryGame/Mods/SML/SML.uplugin" -Raw | ConvertFrom-Json
if($info.SemVersion -ne '3.12.1'){throw 'This run requires SML 3.12.1.'}
$base=(Resolve-Path "$PSScriptRoot/../../../tmp").Path
$stage=if($SecondDrive){'D:\HighwaterQA-700\HWPlay'}else{Join-Path $base 'HWPlay'}
if($SecondDrive -and (Test-Path -LiteralPath 'D:\HighwaterQA-700')){throw 'QA path already in use'}
if(Test-Path -LiteralPath $stage){throw 'Use a clean test workspace. The staging script never merges an existing installation.'}
New-Item -ItemType Directory -Path $stage | Out-Null
foreach($part in 'Engine','FactoryGame/Binaries','FactoryGame/Plugins','FactoryGame/Content','FactoryGame/Mods/SML'){
 & robocopy.exe "$from/$part" "$stage/$part" /E /R:1 /W:1 /XJ /XF *.pdb /NFL /NDL /NP /NJH /NJS
 if($LASTEXITCODE -ge 8){throw "Failed to stage $part"}
}
Write-Output "Test copy staged in $stage"
exit 0
