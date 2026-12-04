Add-Type -AssemblyName System.Drawing
$file = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded/media_1795706452119_1e260c08.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
Write-Host "Image loaded! Width: $($bmp.Width), Height: $($bmp.Height)"
$bmp.Dispose()
