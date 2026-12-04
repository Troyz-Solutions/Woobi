Add-Type -AssemblyName System.Drawing
$file = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706452119_1e260c08.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
$w = $bmp.Width
$h = $bmp.Height
Write-Host "Phone capture: $w x $h"

# Sample 10 vertical points down the center of the image
for ($y = 0.1; $y -le 0.95; $y += 0.05) {
    $py = [Math]::Floor($h * $y)
    $px = [Math]::Floor($w * 0.5)
    $p = $bmp.GetPixel($px, $py)
    $lum = [Math]::Round(0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B, 1)
    Write-Host "Center point y=$py ($([Math]::Round($y,2)) h): R=$($p.R), G=$($p.G), B=$($p.B), Lum=$lum"
}

$bmp.Dispose()
