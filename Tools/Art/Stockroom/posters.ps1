$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path "$PSScriptRoot/../../../../..").Path
$out="$root/output/Overtime-Dev/Dev6-preview"
function StockBrush($hex){[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml("#$hex"))}
function StockFont($n){[Drawing.Font]::new('Segoe UI',$n,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)}
$dark=StockBrush '19242B'
$muted=StockBrush '697579'
$sheet=StockBrush 'E9EBE8'
$tile=StockBrush 'F7F7F4'
$gold=StockBrush 'FBA537'
$mid=[Drawing.StringFormat]::new()
$mid.Alignment='Center'
$mid.LineAlignment='Center'
$head=StockFont 76
$sub=StockFont 39
foreach($key in 'Machines','Parts'){
 $list=Get-Content -LiteralPath "$root/tmp/OTParts6/$key.json" -Raw|ConvertFrom-Json|Sort-Object name
 $m=$key -eq 'Machines'
 if($m){$cols=7;$w=490;$h=474;$s=395;$label=StockFont 25;$num=StockFont 19}
 else{$cols=19;$w=224;$h=229;$s=165;$label=StockFont 18;$num=StockFont 13}
 $width=96+$cols*$w
 $height=232+[int][math]::Ceiling($list.Count/$cols)*$h
 $b=[Drawing.Bitmap]::new($width,$height)
 $g=[Drawing.Graphics]::FromImage($b)
 $g.Clear($sheet.Color)
 $g.TextRenderingHint='AntiAliasGridFit'
 $g.InterpolationMode='HighQualityBicubic'
 $g.FillRectangle($dark,0,0,$width,158)
 $g.FillRectangle($gold,48,35,18,90)
 $g.DrawString('OVERTIME',$head,$tile,88,23)
 $g.DrawString(('/   '+$key.ToUpper()+'   '+$list.Count),$sub,$gold,540,56)
 $g.DrawString('08   /   DEV.6',$sub,$sheet,($width-348),56)
 for($i=0;$i -lt $list.Count;$i++){
  $x=48+($i%$cols)*$w
  $y=191+[int][math]::Floor($i/$cols)*$h
  $g.FillRectangle($tile,$x,$y,($w-5),($h-5))
  $g.DrawString(('{0:000}' -f ($i+1)),$num,$muted,($x+5),($y+4))
  $im=[Drawing.Image]::FromFile($list[$i].image)
  $g.DrawImage($im,[Drawing.Rectangle]::new(($x+($w-5-$s)/2),($y+4),$s,$s))
  $im.Dispose()
  $box=[Drawing.RectangleF]::new(($x+4),($y+$s),($w-13),($h-$s-6))
  $g.DrawString($list[$i].name,$label,$dark,$box,$mid)
 }
 if($m){
  $g.FillRectangle($gold,$x+$w,$y,($w-5),($h-5))
  $g.DrawString('OT',$head,$dark,[Drawing.RectangleF]::new(($x+$w),$y,($w-5),($h-5)),$mid)
 }
 $g.Dispose()
 $b.Save("$out/Overtime-$key.png",[Drawing.Imaging.ImageFormat]::Png)
 $prev=[Drawing.Bitmap]::new($b,920,[int](920*$height/$width))
 $prev.Save("$out/Overtime-$key-small.png",[Drawing.Imaging.ImageFormat]::Png)
 $prev.Dispose()
 $b.Dispose()
 Write-Output "$key $width x $height"
}
