Add-Type -AssemblyName System.Drawing
$file = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706452119_1e260c08.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
$w = $bmp.Width
$h = $bmp.Height

# Find dark pixels (Lum < 100)
$darkPixels = 0
$darkMinX = $w; $darkMaxX = 0; $darkMinY = $h; $darkMaxY = 0

for ($y = 0; $y -lt $h; $y += 4) {
    for ($x = 0; $x -lt $w; $x += 4) {
        $p = $bmp.GetPixel($x, $y)
        $lum = 0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B
        if ($lum -lt 90) {
            $darkPixels++
            if ($x -lt $darkMinX) { $darkMinX = $x }
            if ($x -gt $darkMaxX) { $darkMaxX = $x }
            if ($y -lt $darkMinY) { $darkMinY = $y }
            if ($y -gt $darkMaxY) { $darkMaxY = $y }
        }
    }
}
Write-Host "Dark pixels count: $darkPixels, Bounds: X [$darkMinX, $darkMaxX], Y [$darkMinY, $darkMaxY]"
$bmp.Dispose()
