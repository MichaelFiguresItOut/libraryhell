Add-Type -AssemblyName System.Drawing
function Crop($src, $dst, $fx0, $fy0, $fx1, $fy1, $zoom) {
  $img = [System.Drawing.Image]::FromFile($src)
  $w = $img.Width; $h = $img.Height
  $x0 = [int]($fx0 * $w); $y0 = [int]($fy0 * $h)
  $cw = [int](($fx1 - $fx0) * $w); $ch = [int](($fy1 - $fy0) * $h)
  $rect = New-Object System.Drawing.Rectangle $x0, $y0, $cw, $ch
  $ow = $cw * $zoom; $oh = $ch * $zoom
  $bmp = New-Object System.Drawing.Bitmap $ow, $oh
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'NearestNeighbor'
  $dstRect = New-Object System.Drawing.Rectangle([int]0, [int]0, [int]$ow, [int]$oh)
  $g.DrawImage($img, $dstRect, $rect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $bmp.Save($dst)
  $bmp.Dispose(); $img.Dispose()
  Write-Host "$dst $($w)x$h"
}
Crop 'C:\PIWorkspace\book-hell\collisions bedroom1.png' 'C:\PIWorkspace\book-hell\crop_b1.png' 0.55 0.25 0.65 0.70 3
Crop 'C:\PIWorkspace\book-hell\collisions bedroom2.png' 'C:\PIWorkspace\book-hell\crop_b2.png' 0.24 0.08 0.34 0.75 3