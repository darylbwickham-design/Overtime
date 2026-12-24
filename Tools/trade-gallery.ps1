$ErrorActionPreference='Stop'
[Diagnostics.Process]::GetCurrentProcess().PriorityClass='BelowNormal'
Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$target="$root/output/Overtime-Dev/Parts-dev5"
New-Item -ItemType Directory -Path $target -Force|Out-Null
$work="$root/tmp/OTFinish6"
$items=Get-Content "$PSScriptRoot/../Design/parts-dev5.json" -Raw | ConvertFrom-Json
$names=@{}
foreach($i in $items){$names[$i.k.Substring(5)]=$i.title}
function New-Ink($s){[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($s))}
function New-Typeface($s){[Drawing.Font]::new('Segoe UI',$s,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)}
$paper=New-Ink '#e4e2da'
$dark=New-Ink '#19232a'
$slate=New-Ink '#b6c0c1'
$white=New-Ink '#ffffff'
$orange=New-Ink '#eb953d'
$heading=New-Typeface 29
$caption=New-Typeface 14
$small=New-Typeface 12
function Start-Board($w,$h,$title){
 $script:bmp=[Drawing.Bitmap]::new($w,$h)
 $script:g=[Drawing.Graphics]::FromImage($bmp)
 $g.InterpolationMode='HighQualityBicubic'
 $g.PixelOffsetMode='HighQuality'
 $g.SmoothingMode='AntiAlias'
 $g.TextRenderingHint='AntiAliasGridFit'
 $g.Clear($dark.Color)
 $g.FillRectangle($orange,20,21,6,29)
 $g.DrawString('OVERTIME',$heading,$white,35,13)
 $g.DrawString($title,$caption,$slate,210,27)
}
function Save-Board($name){$bmp.Save("$target/$name.png",[Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$bmp.Dispose()}
function Draw-Part($key,$x,$y,$w,$hd=$false){
 $src=if($hd){"$work/HD"}else{$work}
 $pic=[Drawing.Image]::FromFile("$src/OTProfiles/Raw/I_P_V3_$key.png")
 $g.DrawImage($pic,[Drawing.Rectangle]::new($x,$y,$w,$w))
 $pic.Dispose()
}
function Show-Grid($keys,$cols,$sz,$file,$title,$hd){
 $cell=$sz+14
 $h=$sz+34
 Start-Board (32+$cols*$cell) (86+$h*[Math]::Ceiling($keys.Count/$cols)) $title
 $fmt=[Drawing.StringFormat]::new()
 $fmt.Alignment='Center'
 $fmt.LineAlignment='Center'
 foreach($i in 0..($keys.Count-1)){
  $x=17+$cell*($i%$cols)
  $y=68+$h*[Math]::Floor($i/$cols)
  $key=$keys[$i]
  $g.FillRectangle($paper,$x,$y,($cell-3),($h-3))
  Draw-Part $key ($x+5) ($y+2) $sz $hd
  $g.DrawString($names[$key],$small,$dark,[Drawing.RectangleF]::new($x,($y+$sz-1),($cell-3),31),$fmt)
 }
 $fmt.Dispose()
 Save-Board $file
}
$keys=@((Get-Content "$PSScriptRoot/../Design/part-review-dev5.json" -Raw|ConvertFrom-Json).items|ForEach-Object {$_.k.Substring(5)})
for($i=0;$i -lt $keys.Count;$i+=60){
 $n=1+$i/60
 Show-Grid @($keys|Select-Object -Skip $i -First 60) 8 102 "Review-$n" "SAMPLE   /   $n OF 3" $false
}
Show-Grid @('LimeMeal','OT_Cement','TapBox','OT_Cable') 4 193 "Trade" "PARTS   /   8.0.0-dev.5" $true
$keys=@('LimeMeal','OT_Cement','TapBox','OT_Cable')
Start-Board 485 224 'INVENTORY    /    54 PX'
foreach($j in 0,1){
 $work="$root/tmp/OTFinish"+(5+$j)
 $g.DrawString(@('Before','Dev.5 update')[$j],$caption,$white,26,(94+69*$j))
 for($i=0;$i -lt 4;$i++){
  $x=175+67*$i
  $y=74+69*$j
  $g.FillRectangle($paper,$x,$y,63,63)
  Draw-Part $keys[$i] ($x+4) ($y+4) 54
 }
}
Save-Board 'Trade-inventory'
$work="$root/tmp/OTFinish6"
$groups=Get-Content "$PSScriptRoot/../Design/review-groups.json" -Raw|ConvertFrom-Json
Show-Grid $groups.Rework 7 124 'Reworked' '34 REWORKED PARTS    /    DEV.5' $false
Show-Grid $groups.Detail 8 115 'Details' '50 PARTS    /    DEV.5' $false
