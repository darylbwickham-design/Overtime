param([string]$Engine='D:/UECSS87/Engine',[string]$ProjectRoot='',[int]$Parallel=4,[switch]$Fixture)
$ErrorActionPreference='Stop'
$mod=(Resolve-Path "$PSScriptRoot/..").Path
if (!$ProjectRoot){$ProjectRoot=(Resolve-Path "$mod/../../tmp/FL3121").Path}
$project=Join-Path $ProjectRoot 'FactoryGame.uproject'
$dst=Join-Path $ProjectRoot 'Mods/Highwater'
$ver=Get-Content -Raw "$ProjectRoot/Mods/SML/SML.uplugin" | ConvertFrom-Json
if($ver.SemVersion -ne '3.12.1'){throw 'Expected SML 3.12.1'}
if ((Resolve-Path -LiteralPath $mod).Path -ne [IO.Path]::GetFullPath($dst)){
 New-Item -ItemType Directory -Force -Path $dst | Out-Null
 Copy-Item -LiteralPath "$mod/Highwater.uplugin","$mod/Source","$mod/Resources" -Destination $dst -Force -Recurse
}
# A fixture appends diagnostics to the SDK translation unit. Copy-Item can
# preserve the older original timestamp, so invalidate the unity object too.
if(!$Fixture){
 $catalogFile=Join-Path $dst 'Source/Highwater/Private/WorksCatalog.cpp'
 (Get-Item -LiteralPath $catalogFile).LastWriteTimeUtc=[DateTime]::UtcNow
}
if($Fixture){
 if($dst -ne (Resolve-Path "$mod/../../tmp/FL3121/Mods/Highwater").Path){throw 'Fixtures require an isolated build tree'}
 node "$PSScriptRoot/fixture.cjs"
 if($LASTEXITCODE){throw 'Fixture generation failed'}
}
$env:PSModulePath = (Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/Modules') + ';' + $env:PSModulePath
& (Join-Path $Engine 'Build/BatchFiles/Build.bat') FactoryGameSteam Win64 Shipping "-Project=$project" -Module=Highwater -NoHotReload -NoUBTMakefiles -DisableAdaptiveUnity "-MaxParallelActions=$Parallel" -NoUBA
exit $LASTEXITCODE
