# Temporary camera footage only. Never read an active frame stream. The
# recorder must be on a later shot, or must have exited, before opening it.
function Save-HighwaterFrames([string]$FrameFolder,[string]$Report,[bool]$Finished){
 $project=(Resolve-Path "$PSScriptRoot/../../../tmp").Path
 $limit=Join-Path $project 'HWPlay/Frames'
 $dir=Get-Item -LiteralPath $FrameFolder
 if($dir.Parent.FullName -ne [IO.Path]::GetFullPath($limit) -or $dir.Name -notmatch '^[A-Za-z0-9_-]+$'){throw 'Unrecognised recording directory'}
 foreach($ancestor in $dir,$dir.Parent,$dir.Parent.Parent){
  if($ancestor.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Test copy cannot have links'}
 }
 if(!(Test-Path -LiteralPath $Report)){return}
 $ff=if($env:FFMPEG_BIN){Join-Path $env:FFMPEG_BIN 'ffmpeg.exe'}else{'C:/Program Files/Tracktion/Waveform 13/ffmpeg.exe'}
 # The live log can grow while Get-Content is reading, including at shutdown.
 [string]$log=(Get-Content -LiteralPath $Report -Raw) -join ''
 if(!$log){return}
 $list=[regex]::Matches($log,'QA film recorded id=(\d\d) model=(\w+) vanilla=None frames=(\d+)')
 foreach($r in $list){
  $head=$r.Groups[1].Value+'-'+$r.Groups[2].Value
  if(!$Finished -and ($log.IndexOf('QA film shot ',[int]$r.Index,[StringComparison]::Ordinal) -lt 0)){continue}
  $file=Join-Path $dir.FullName ($head+'.bgr')
  if(!(Test-Path -LiteralPath $file)){continue}
  $original=Get-Item -LiteralPath $file
  $expected=1920L*1080*3*[int]$r.Groups[3].Value
  if(($original.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $original.DirectoryName -ne $dir.FullName -or $original.Length -ne $expected){throw "Unexpected recording $head"}
  $out=Join-Path $dir.FullName ($head+'.lossless.mp4')
  if(!(Test-Path -LiteralPath $out)){
   & $ff -v error -xerror -n -nostdin -f rawvideo -video_size 1920x1080 -framerate 30 -pixel_format bgr24 -i $file -an -c:v libx264rgb -preset ultrafast -threads 3 -crf 0 -pix_fmt bgr24 $out
   if($LASTEXITCODE){throw 'Lossless pass failed'}
  }
  $decoded=& $ff -v error -xerror -nostdin -threads 3 -i $out -pix_fmt bgr24 -threads 2 -f hash -hash sha256 -
  if($LASTEXITCODE -or $decoded -ne ('SHA256='+(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash)){throw "Image stream mismatch $head"}
  Remove-Item -LiteralPath $original.FullName -ErrorAction Stop
  Write-Output "Verified and compressed $head, $($r.Groups[3].Value) frames"
  if(!$Finished){return}
 }
}
