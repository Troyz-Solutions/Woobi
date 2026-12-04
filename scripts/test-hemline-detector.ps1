Add-Type -AssemblyName System.Drawing

function Test-Hemline($filePath, $label) {
    $bmp = [System.Drawing.Bitmap]::FromFile($filePath)
    $w = $bmp.Width
    $h = $bmp.Height

    # 1. Torso core sampling (y: 0.35 to 0.52, x: 0.38 to 0.62)
    $tY1 = [Math]::Floor($h * 0.35)
    $tY2 = [Math]::Floor($h * 0.52)
    $tX1 = [Math]::Floor($w * 0.38)
    $tX2 = [Math]::Floor($w * 0.62)

    $rSum = 0; $gSum = 0; $bSum = 0; $count = 0
    for ($y = $tY1; $y -lt $tY2; $y += 2) {
        for ($x = $tX1; $x -lt $tX2; $x += 2) {
            $p = $bmp.GetPixel($x, $y)
            $rSum += $p.R; $gSum += $p.G; $bSum += $p.B; $count++
        }
    }
    $tR = $rSum / $count
    $tG = $gSum / $count
    $tB = $bSum / $count
    $tLum = 0.299 * $tR + 0.587 * $tG + 0.114 * $tB

    # Compute variance within torso
    $varSum = 0
    for ($y = $tY1; $y -lt $tY2; $y += 4) {
        for ($x = $tX1; $x -lt $tX2; $x += 4) {
            $p = $bmp.GetPixel($x, $y)
            $dist = [Math]::Sqrt(($p.R - $tR)*($p.R - $tR) + ($p.G - $tG)*($p.G - $tG) + ($p.B - $tB)*($p.B - $tB))
            $varSum += $dist * $dist
        }
    }
    $torsoVariance = [Math]::Sqrt($varSum / ($count / 4))
    $threshold = [Math]::Max(36.0, $torsoVariance * 2.2)

    # 2. Row profile & gradient
    $bestY = [Math]::Floor($h * 0.75)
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

        # Score is combination of gradient jump and exceeding threshold
        if ($avgDist -gt $threshold) {
            $score = $grad * 1.5 + ($avgDist - $threshold)
            if ($score -gt $maxScore) {
                $maxScore = $score
                $bestY = $y
            }
            # If large abrupt transition, lock it in
            if ($avgDist -gt $threshold * 1.8 -and $grad -gt 8) {
                $bestY = $y
                break
            }
        }
        $prevDist = $avgDist
    }

    Write-Host "$label -> Found Hemline at y=$bestY ($([Math]::Round($bestY / $h, 3)) h), Threshold=$([Math]::Round($threshold, 1))"
    $bmp.Dispose()
    return $bestY
}

Test-Hemline 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706269139_ada6bfc4.jpg' 'Front Photo'
Test-Hemline 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706327600_7c8606ce.jpg' 'Back Photo'
