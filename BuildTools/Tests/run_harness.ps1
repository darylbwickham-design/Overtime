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
    'namespace HWInduction { constexpr FRow Rows[] = {'
    Get-Content -LiteralPath "$source/RiftParts.inl" | Where-Object { $_ -match '^\{0, ERiftRig::Bay,' }
    '}; }'
    'namespace Miner {'
    Get-MethodBlock Works.cpp 'int32 AHWWorksPreview::GetRotationStep() const' ' extern bool HWSnapWorkshop(AActor*,const FHitResult&);'
    'return false; } }'
    Get-MethodBlock Station.cpp 'static const HWInduction::FRow* HWWorkshopSeat(' 'static const HWInduction::FRow* HWWorkshopHit('
    'void Intro::Poll() {'
    Get-MethodBlock Works.cpp '   if(!Order&&!Skip&&!Intro->GetIsTutorialCompleted()){' '   if(Order==1&&LastInduction!=Course)'
    '}'
    Get-MethodBlock FieldStand.cpp 'int32 Capacity(' "`n}"
    Get-MethodBlock FieldStand.cpp 'struct FHWWorkshopReservation' 'AActor* AHWWorksPreview::Construct'
    Get-MethodBlock FieldStand.cpp 'bool AHWFieldStand::HasFreeDrive(' 'void AHWWorksPreview::CheckValidPlacement'
    Get-MethodBlock FieldStand.cpp 'void AHWFieldStand::Reconcile(' 'void UHWWorkshopRegistry::Initialize('
    Get-MethodBlock MineHead.cpp 'void AHWFieldDrill::ReserveDrive(' 'void AHWFieldDrill::ReturnDrive('
    Get-MethodBlock FieldStand.cpp 'void AHWFieldStand::Release()' 'void AHWFieldStand::Dismantle_Implementation'
    Get-MethodBlock MineHead.cpp 'void AHWCompactDrill::SyncOreOutput' 'void AHWFieldDrill::BeginPlay'
    Get-MethodBlock MineHead.cpp 'void AHWCompactDrill::DetectOre' 'extern int HWTraining'
    'namespace HWOutpostFootprint {'
    Get-MethodBlock OutpostFootprint.h 'inline constexpr double DeckRise' 'struct FExtension'
    'struct FExtension { double Yaw,Start,End,Lateral,HalfWidth,Top; };'
    Get-MethodBlock OutpostFootprint.h 'inline constexpr FExtension Extensions' "`n}"
    '}'
    'AHWOutpostFoundation::AHWOutpostFoundation() {'
    Get-MethodBlock Works.cpp 'auto Region=[this](FVector Min,FVector Max)' "`n}"
    '}'
    Get-MethodBlock Expedition.cpp 'void AHWOutpostFoundation::GetDismantleRefund_Implementation' 'void AHWOutpostFoundation::GetChildDismantleActors_Implementation'
    Get-MethodBlock Station.cpp 'void AHWOutpostFoundation::ReleaseRiftDisplay()' 'void AHWOutpostFoundation::EndPlay'
    Get-MethodBlock Works.cpp 'bool AHWOutpostPreview::FitTerrain' 'void AHWOutpostPreview::CheckValidPlacement'
) | Set-Content -LiteralPath "$testDir/ClassicMethods.inl" -Encoding utf8
Get-MethodBlock Radio.cpp 'void UHighwaterWorld::Silence()' 'void UHighwaterWorld::PollKeys()' |
    Set-Content -LiteralPath "$testDir/RadioMethods.inl" -Encoding utf8
@(
    Get-MethodBlock Works.cpp ' static bool ReplaceVanillaVoice(' ' static void FilterMessages('
    Get-MethodBlock Radio.cpp ' constexpr float VoiceTrim=' ' float Volume()'
) | Set-Content -LiteralPath "$testDir/VoiceRules.inl" -Encoding utf8
$vsWhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$vsRoot = & $vsWhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
Import-Module "$vsRoot/Common7/Tools/Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath $vsRoot -SkipAutomaticLocation -DevCmdArguments '-arch=x64 -host_arch=x64' | Out-Null
& cl.exe /nologo /EHsc /std:c++20 "/I$testDir" "/Fo$testDir/ClassicHarness.obj" "/Fe$testDir/ClassicHarness.exe" "$PSScriptRoot/ClassicHarness.cpp"
if($LASTEXITCODE){throw 'Harness compile failed'}
& "$testDir/ClassicHarness.exe"
if($LASTEXITCODE){throw 'Harness failed'}
