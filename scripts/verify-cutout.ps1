Add-Type -AssemblyName System.Drawing

$file = 's:/Fashion_App/test_precision_segmented_front.png'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
$w = $bmp.Width
$h = $bmp.Height

Write-Host "Inspecting precision segmented front: $w x $h"

# Check pixels at row 780 (shirt) vs row 800 (pants area) vs row 850 (sleeves)
$centerPants = $bmp.GetPixel([Math]::Floor($w * 0.5), 800)
Write-Host "Center row 800 (pants area) Alpha: $($centerPants.A) (Should be 0!)"

$centerShirt = $bmp.GetPixel([Math]::Floor($w * 0.5), 750)
Write-Host "Center row 750 (shirt area) Alpha: $($centerShirt.A), RGB($($centerShirt.R), $($centerShirt.G), $($centerShirt.B))"

$leftSleeve = $bmp.GetPixel([Math]::Floor($w * 0.18), 750)
Write-Host "Left sleeve row 750 Alpha: $($leftSleeve.A), RGB($($leftSleeve.R), $($leftSleeve.G), $($leftSleeve.B))"

$rightSleeve = $bmp.GetPixel([Math]::Floor($w * 0.82), 750)
Write-Host "Right sleeve row 750 Alpha: $($rightSleeve.A), RGB($($rightSleeve.R), $($rightSleeve.G), $($rightSleeve.B))"

$bmp.Dispose()
