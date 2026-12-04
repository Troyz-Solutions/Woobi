Add-Type -AssemblyName System.Drawing

$file = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706269139_ada6bfc4.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
$w = $bmp.Width
$h = $bmp.Height

Write-Host "Running new precision segmentation on $w x $h..."

# 1. Background perimeter sampling
$rSum = 0; $gSum = 0; $bSum = 0; $bgCount = 0
for ($x = 0; $x -lt $w; $x += 4) {
    $p = $bmp.GetPixel($x, 2)
    $rSum += $p.R; $gSum += $p.G; $bSum += $p.B; $bgCount++
}
for ($y = 10; $y -lt ($h - 10); $y += 4) {
    $p1 = $bmp.GetPixel(2, $y)
    $p2 = $bmp.GetPixel($w - 3, $y)
    $rSum += $p1.R + $p2.R; $gSum += $p1.G + $p2.G; $bSum += $p1.B + $p2.B; $bgCount += 2
}
$bgR = $rSum / $bgCount; $bgG = $gSum / $bgCount; $bgB = $bSum / $bgCount
Write-Host "Perimeter BG: RGB($([Math]::Round($bgR)), $([Math]::Round($bgG)), $([Math]::Round($bgB)))"

# 2. Torso core sampling (y: 0.35 to 0.52, x: 0.38 to 0.62)
$tY1 = [Math]::Floor($h * 0.35); $tY2 = [Math]::Floor($h * 0.52)
$tX1 = [Math]::Floor($w * 0.38); $tX2 = [Math]::Floor($w * 0.62)
$tRSum = 0; $tGSum = 0; $tBSum = 0; $tCount = 0
for ($y = $tY1; $y -lt $tY2; $y += 2) {
    for ($x = $tX1; $x -lt $tX2; $x += 2) {
        $p = $bmp.GetPixel($x, $y)
        $dist = [Math]::Sqrt(($p.R - $bgR)*($p.R - $bgR) + ($p.G - $bgG)*($p.G - $bgG) + ($p.B - $bgB)*($p.B - $bgB))
        if ($dist -gt 25) {
            $tRSum += $p.R; $tGSum += $p.G; $tBSum += $p.B; $tCount++
        }
    }
}
$tR = $tRSum / $tCount; $tG = $tGSum / $tCount; $tB = $tBSum / $tCount
$tLum = 0.299 * $tR + 0.587 * $tG + 0.114 * $tB
Write-Host "Torso Core: RGB($([Math]::Round($tR)), $([Math]::Round($tG)), $([Math]::Round($tB))), Lum=$([Math]::Round($tLum))"

# 3. Dynamic hemline detection
$bestY = [Math]::Floor($h * 0.76)
$maxScore = -1
$prevDist = 0
for ($y = [Math]::Floor($h * 0.48); $y -lt [Math]::Floor($h * 0.85); $y++) {
    $rowDist = 0; $rc = 0
    for ($x = $tX1; $x -lt $tX2; $x += 2) {
        $p = $bmp.GetPixel($x, $y)
        $dist = [Math]::Sqrt(($p.R - $tR)*($p.R - $tR) + ($p.G - $tG)*($p.G - $tG) + ($p.B - $tB)*($p.B - $tB))
        $rowDist += $dist; $rc++
    }
    $avgDist = $rowDist / $rc
    $grad = [Math]::Max(0, $avgDist - $prevDist)
    if ($avgDist -gt 38) {
        $score = $grad * 1.5 + ($avgDist - 38)
        if ($score -gt $maxScore) {
            $maxScore = $score
            $bestY = $y
        }
        if ($avgDist -gt 70 -and $grad -gt 8) {
            $bestY = $y
            break
        }
    }
    $prevDist = $avgDist
}
Write-Host "Detected Shirt Hemline: row $bestY ($([Math]::Round($bestY / $h, 3)) h)"

# 4. Generate Output Bitmap with transparent background
$outBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# Central torso horizontal bounds for hemline truncation
$torsoLeft = [Math]::Floor($w * 0.26)
$torsoRight = [Math]::Floor($w * 0.74)

for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
        $p = $bmp.GetPixel($x, $y)
        $r = $p.R; $g = $p.G; $b = $p.B
        $lum = 0.299 * $r + 0.587 * $g + 0.114 * $b

        # Distance to perimeter background
        $distBg = [Math]::Sqrt(($r - $bgR)*($r - $bgR) + ($g - $bgG)*($g - $bgG) + ($b - $bgB)*($b - $bgB))
        $keep = ($distBg -gt 28)

        # Skin test (YCbCr)
        $cb = 128 - 0.168736 * $r - 0.331264 * $g + 0.5 * $b
        $cr = 128 + 0.5 * $r - 0.418688 * $g - 0.081312 * $b
        $isSkin = ($cb -ge 77 -and $cb -le 135 -and $cr -ge 130 -and $cr -le 178 -and $r -gt $g -and $g -gt ($b * 0.65))

        # Remove head & neck (top 26%)
        if ($y -lt [Math]::Floor($h * 0.26)) {
            if ($isSkin -or $y -lt [Math]::Floor($h * 0.18)) {
                $keep = $false
            }
        }

        # Remove trousers below hemline in central torso zone
        if ($y -ge $bestY -and $x -ge $torsoLeft -and $x -le $torsoRight) {
            $keep = $false
        }

        # Remove hands below waist on the sides
        if ($y -gt [Math]::Floor($h * 0.62) -and ($x -lt $torsoLeft -or $x -gt $torsoRight) -and $isSkin) {
            $keep = $false
        }

        if ($keep) {
            $outBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $r, $g, $b))
        } else {
            $outBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        }
    }
}

$outPath = 's:/Fashion_App/test_precision_segmented_front.png'
$outBmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
Write-Host "Saved precision front cutout to: $outPath"

$bmp.Dispose()
$outBmp.Dispose()
