param([string]$Zip)
$ErrorActionPreference='Stop'
$keyFile=Join-Path $env:LOCALAPPDATA 'OvertimeReleaseKey/v1.dpapi'
$pub=Join-Path $PSScriptRoot 'Updater/Release.pub'
$ec=[Security.Cryptography.ECDsa]::Create([Security.Cryptography.ECCurve+NamedCurves]::nistP256)
if(Test-Path -LiteralPath $keyFile){
 $raw=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($keyFile),$null,'CurrentUser')
 $n=0
 $ec.ImportPkcs8PrivateKey($raw,[ref]$n)
}else{
 if(Test-Path -LiteralPath $pub){throw "Original signing key required"}
 [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($keyFile))|Out-Null
 [IO.File]::WriteAllBytes($keyFile,[Security.Cryptography.ProtectedData]::Protect($ec.ExportPkcs8PrivateKey(),$null,'CurrentUser'))
}
$publicKey=[Convert]::ToBase64String($ec.ExportSubjectPublicKeyInfo())
if(Test-Path -LiteralPath $pub){
 if((Get-Content $pub -Raw).Trim() -cne $publicKey){throw 'Signer mismatch'}
}else{Set-Content $pub $publicKey -Encoding ascii}
if($Zip){
 $file=(Get-Item -LiteralPath $Zip).FullName
 $digest=[Convert]::FromHexString((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash)
 [IO.File]::WriteAllBytes("$file.sig",$ec.SignHash($digest))
}
$ec.Dispose()
