$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Drawing
$dir=Resolve-Path "$PSScriptRoot/../../../tmp/OTFinish6/OTProfiles/Raw"
$files=Get-ChildItem $dir -Filter I_P_V3_*.png
$root="$PSScriptRoot/../Design"
$thumbs=[Drawing.Bitmap]::new(24,24)
$g=[Drawing.Graphics]::FromImage($thumbs)
$g.InterpolationMode="HighQualityBicubic"
$lines=foreach($f in $files){
 $im=[Drawing.Image]::FromFile($f.FullName)
 $g.Clear([Drawing.Color]::LightGray)
 $g.DrawImage($im,0,0,24,24)
 $im.Dispose()
 $buf=[byte[]]::new(1728);$k=0
 for($y=0;$y -lt 24;$y++){for($x=0;$x -lt 24;$x++){
 $p=$thumbs.GetPixel($x,$y);$buf[$k++]=$p.R;$buf[$k++]=$p.G;$buf[$k++]=$p.B}}
 $f.BaseName.Substring(7)+' '+[Convert]::ToBase64String($buf)
}
$g.Dispose();$thumbs.Dispose()
$lines | Set-Content -Encoding ascii "$dir/../dev5-thumbs.txt"
$lines.Count
