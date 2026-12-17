Add-Type -AssemblyName System.Drawing
$src = 'C:\Users\tubat\.pi\agent\chrome-connector\screenshots\2026-12-16_14-10-37-yuej.png'
$dst = 'C:\PIWorkspace\book-hell\crop_band2.png'
$img = [System.Drawing.Image]::FromFile($src)
$w = $img.Width; $h = $img.Height
$rect = New-Object System.Drawing.Rectangle([int]300, [int]220, [int]260, [int]260)
$zoom = 6
$ow = $rect.Width * $zoom; $oh = $rect.Height * $zoom
$bmp = New-Object System.Drawing.Bitmap $ow, $oh
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = 'NearestNeighbor'
$dstRect = New-Object System.Drawing.Rectangle([int]0, [int]0, [int]$ow, [int]$oh)
$g.DrawImage($img, $dstRect, $rect, [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
$bmp.Save($dst)
Write-Host "saved $dst"