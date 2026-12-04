Add-Type -AssemblyName System.Drawing
$file = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706327600_7c8606ce.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
$w = $bmp.Width
$h = $bmp.Height
Write-Host "Testing model BACK photo: $w x $h"

# Sample torso from y = 0.32 to 0.55, x = 0.35 to 0.65
$tY1 = [Math]::Floor($h * 0.32)
$tY2 = [Math]::Floor($h * 0.55)
$tX1 = [Math]::Floor($w * 0.35)
$tX2 = [Math]::Floor($w * 0.65)

$rSum = 0; $gSum = 0; $bSum = 0; $count = 0
for ($y = $tY1; $y -lt $tY2; $y += 2) {
    for ($x = $tX1; $x -lt $tX2; $x += 2) {
        $p = $bmp.GetPixel($x, $y)
        $rSum += $p.R; $gSum += $p.G; $bSum += $p.B; $count++
    }
}
$tR = [Math]::Round($rSum / $count)
$tG = [Math]::Round($gSum / $count)
$tB = [Math]::Round($bSum / $count)
$tLum = 0.299 * $tR + 0.587 * $tG + 0.114 * $tB
Write-Host "Back Torso Mean RGB: ($tR, $tG, $tB), Lum: $tLum"

# Now scan rows from y = 0.50 to 0.85
for ($y = [Math]::Floor($h * 0.55); $y -lt [Math]::Floor($h * 0.85); $y += 8) {
    $rowLum = 0; $rowDist = 0; $rc = 0
    for ($x = $tX1; $x -lt $tX2; $x += 2) {
        $p = $bmp.GetPixel($x, $y)
        $lum = 0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B
        $dist = [Math]::Sqrt(($p.R - $tR)*($p.R - $tR) + ($p.G - $tG)*($p.G - $tG) + ($p.B - $tB)*($p.B - $tB))
        $rowLum += $lum; $rowDist += $dist; $rc++
    }
    $avgLum = [Math]::Round($rowLum / $rc, 1)
    $avgDist = [Math]::Round($rowDist / $rc, 1)
    $ratio = [Math]::Round($y / $h, 3)
    Write-Host "Row y=$y ($ratio h): AvgLum=$avgLum (diff=$([Math]::Round([Math]::Abs($avgLum - $tLum), 1))), AvgDist=$avgDist"
}

$bmp.Dispose()
