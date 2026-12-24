Add-Type -AssemblyName System.Drawing
$b=[Drawing.Bitmap]::new(512,512)
$g=[Drawing.Graphics]::FromImage($b)
$g.Clear([Drawing.Color]::Black)
$g.TextRenderingHint='AntiAliasGridFit'
function Write-InkLine($label,$x,$y,$w,$h){
 $p=[Drawing.Drawing2D.GraphicsPath]::new()
 $p.AddString($label,[Drawing.FontFamily]::new('Arial'),1,90,[Drawing.PointF]::new(0,0),[Drawing.StringFormat]::GenericTypographic)
 $a=$p.GetBounds()
 $m=[Drawing.Drawing2D.Matrix]::new()
 $m.Translate($x,$y)
 $m.Scale(($w/$a.Width),($h/$a.Height))
 $m.Translate((-$a.X),(-$a.Y))
 $p.Transform($m)
 $g.FillPath([Drawing.Brushes]::White,$p)
 $p.Dispose()
 $m.Dispose()
}
Write-InkLine 'G R O U N D' 151 215 131 19
Write-InkLine 'CHALK' 149 243 240 49
Write-InkLine 'CHALK' 151 362 122 24
Write-InkLine 'CaCO3' 292 364 49 12
Write-InkLine 'FINE GRADE' 292 380 49 6
Write-InkLine 'CaCO3' 75 225 31 10
Write-InkLine 'FINE' 74 247 34 12
Write-InkLine 'GRADE' 74 263 34 9
$rect=[Drawing.Rectangle]::new(0,0,512,512)
$data=$b.LockBits($rect,[Drawing.Imaging.ImageLockMode]::ReadOnly,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$bytes=[byte[]]::new(1048576)
[Runtime.InteropServices.Marshal]::Copy($data.Scan0,$bytes,0,$bytes.Length)
$b.UnlockBits($data)
$g.Dispose()
$b.Dispose()
[Console]::OpenStandardOutput().Write($bytes,0,$bytes.Length)
