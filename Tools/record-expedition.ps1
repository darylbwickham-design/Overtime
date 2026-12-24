param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z][a-z0-9-]{4,28}[a-z0-9]$')][string]$Project,[string]$Gcloud='gcloud',[string]$Only='')
$ErrorActionPreference='Stop'
$env:CLOUDSDK_CORE_DISABLE_USAGE_REPORTING='true'
$mod=(Resolve-Path "$PSScriptRoot/..").Path
$dir=(New-Item -ItemType Directory -Path "$mod/Resources/Voice" -Force).FullName
$scripts=Get-Content "$mod/Design/expedition-voice.json" -Raw -Encoding utf8 | ConvertFrom-Json
$signature="$mod/Design/expedition-recordings.json"
$known=@{}
if(Test-Path -LiteralPath $signature){
 $json=Get-Content -LiteralPath $signature -Raw|ConvertFrom-Json
 foreach($row in $json.PSObject.Properties){$known[$row.Name]=$row.Value}
}
$sha=[Security.Cryptography.SHA256]::Create()
$headers=$null
foreach($line in $scripts.PSObject.Properties){
 $cue=$line.Name
 if($Only -and $cue -ne $Only){continue}
 if($cue -notmatch '^(Exp|Study|Order|Trial|Family|Hub)[0-9]+$'){throw 'Unexpected line name'}
 $file=Join-Path $dir "$cue.wav"
 $phrases=$line.Value|ForEach-Object {[System.Security.SecurityElement]::Escape($_.Replace('F7','F seven').Replace('louvres','louvers'))}
 $markup='<speak>'+($phrases -join '<break time="550ms"/>')+'</speak>'
 $payload=[ordered]@{
  input=@{ssml=$markup}
  voice=[ordered]@{languageCode='en-US';name='en-US-Wavenet-C'}
  audioConfig=[ordered]@{audioEncoding='LINEAR16';sampleRateHertz=24000;pitch=-1.2}
 }|ConvertTo-Json -Compress -Depth 5
 $raw=[Text.Encoding]::UTF8.GetBytes($payload)
 $digest=[BitConverter]::ToString($sha.ComputeHash($raw)).Replace('-','')
 if((Test-Path $file) -and $known[$cue] -eq $digest){continue}
 if(!$headers){
  $adc=& $Gcloud auth application-default print-access-token --quiet 2>$null
  if($LASTEXITCODE -or !$adc){throw 'Google application-default login required'}
  $headers=@{Authorization="Bearer $adc";'x-goog-user-project'=$Project}
 }
 for($try=0;$try -lt 4;$try++){
  try{
   $reply=Invoke-RestMethod -Uri 'https://texttospeech.googleapis.com/v1/text:synthesize' -Method Post -ContentType 'application/json; charset=utf-8' -Headers $headers -Body $raw -TimeoutSec 45
   break
  }catch{
   $status=[int]$_.Exception.Response.StatusCode
   if($try -ge 3 -or $status -in 400,401,403){throw "Cloud TTS failed on $cue (HTTP $status)"}
   Start-Sleep -Seconds (2+$try)
  }
 }
 $bytes=[Convert]::FromBase64String($reply.audioContent)
 if($bytes.Length -lt 24044 -or [Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'RIFF'){throw "Invalid audio for $cue"}
 [IO.File]::WriteAllBytes($file,$bytes)
 $known[$cue]=$digest
 $known |ConvertTo-Json|Set-Content -Path $signature -Encoding ascii
 Write-Output "Rendered $cue ($($bytes.Length) bytes)"
}

