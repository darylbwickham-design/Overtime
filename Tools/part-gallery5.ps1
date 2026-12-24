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
Show-Grid @('Tin','Aluminium','Steel','Iron','DPCement','DPHydrogen','DPDiesel','DPProcessWater','OT_IronScrew','Gear','Sheet','OT_IronPlate','CuRod','OT_Wire','Bearingset','Motor') 4 208 'Parts' 'PARTS    /    HD    /    8.0.0-dev.5' $true
$raw=@('Siderite','Chalcopyrite','Marl','Shale','Quartzite','Laterite','Brimstone','Auriferite','Breccia','Veinstone')
$crushed=@('Crush','OT_OreCopper','LimeMeal','DPCoal','OT_RawQuartz','OT_OreBauxite','DPSulfur','OT_OreGold','OT_SAM','OT_OreUranium')
Start-Board 960 425 'SMM    /    SCANNER AND INVENTORY SIZE CHECK'
for($i=0;$i -lt 10;$i++){
 $x=19+92*$i
 $g.FillRectangle($orange,$x,67,90,80)
 Draw-Part $raw[$i] ($x+13) 75 64
 Draw-Part $raw[$i] ($x+13) 153 64
 $g.DrawString($names[$raw[$i]],$small,$white,[Drawing.RectangleF]::new($x,220,91,42))
 for($j=0;$j -lt 2;$j++){
  $y=262+70*$j
  $g.FillRectangle($paper,($x+11),$y,64,64)
  $key=if(!$j){$raw[$i]}else{$crushed[$i]}
  Draw-Part $key ($x+15) ($y+3) 56
  $g.FillRectangle($orange,($x+44),($y+47),31,17)
  $g.DrawString('112',$small,$white,($x+48),($y+46))
 }
}
Save-Board 'Scanner'
for($i=0;$i -lt $items.Count;$i+=90){
 $keys=@($items|Select-Object -Skip $i -First 90|ForEach-Object {$_.k.Substring(5)})
 $p=1+$i/90
 Show-Grid $keys 9 126 "Catalogue-$p" "SMM    /    INVENTORY    /    $p OF 6" $false
}
Start-Board 1232 1180 'SMM    /    ALL 522 PARTS AT 48 PX'
for($n=0;$n -lt $items.Count;$n++){
 $x=18+52*($n%23)
 $y=69+48*[Math]::Floor($n/23)
 $g.FillRectangle($paper,$x,$y,50,46)
 Draw-Part $items[$n].k.Substring(5) ($x+1) ($y-1) 48
}
Save-Board 'Inventory'
