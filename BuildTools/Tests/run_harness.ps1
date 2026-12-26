$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path "$PSScriptRoot/../..").Path
$source = Join-Path $repo 'Source/Highwater/Private'
$testDir = New-Item -ItemType Directory -Force -Path "$repo/dist/harness"
function Get-MethodBlock([string]$FileName,[string]$StartText,[string]$EndText) {
    $contents = Get-Content -Raw -LiteralPath (Join-Path $source $FileName)
    $startAt = $contents.IndexOf($StartText)
    $endAt = $contents.IndexOf($EndText,$startAt)
    if ($startAt -lt 0 -or $endAt -le $startAt) {throw "Method missing: $StartText"}
    $contents.Substring($startAt,$endAt-$startAt)
}
# Generate the test include from the exact implementation under test.
@(
    Get-MethodBlock FieldStand.cpp 'struct FHWWorkshopReservation' 'AActor* AHWWorksPreview::Construct'
    Get-MethodBlock FieldStand.cpp 'void AHWFieldStand::Release()' 'void AHWFieldStand::Dismantle_Implementation'
    Get-MethodBlock MineHead.cpp 'void AHWCompactDrill::SyncOreOutput' 'void AHWFieldDrill::BeginPlay'
    Get-MethodBlock MineHead.cpp 'void AHWCompactDrill::DetectOre' 'extern int HWTraining'
    Get-MethodBlock Works.cpp 'bool AHWOutpostPreview::FitTerrain' 'void AHWOutpostPreview::CheckValidPlacement'
) | Set-Content -LiteralPath "$testDir/ClassicMethods.inl" -Encoding utf8
$vsWhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$vsRoot = & $vsWhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
Import-Module "$vsRoot/Common7/Tools/Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath $vsRoot -SkipAutomaticLocation -DevCmdArguments '-arch=x64 -host_arch=x64' | Out-Null
& cl.exe /nologo /EHsc /std:c++20 "/I$testDir" "/Fo$testDir/ClassicHarness.obj" "/Fe$testDir/ClassicHarness.exe" "$PSScriptRoot/ClassicHarness.cpp"
if($LASTEXITCODE){throw 'Harness compile failed'}
& "$testDir/ClassicHarness.exe"
if($LASTEXITCODE){throw 'Harness failed'}
