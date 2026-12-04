Add-Type -AssemblyName System.Drawing
$dir = 'C:/Users/suriy/.gemini/antigravity/brain/5f88950f-5720-4a88-a809-d2d285b36106/.user_uploaded'
$files = Get-ChildItem $dir | Where-Object { $_.Name -like "*1795706*" }
foreach ($f in $files) {
    try {
        $bmp = [System.Drawing.Bitmap]::FromFile($f.FullName)
        Write-Host "$($f.Name): $($bmp.Width) x $($bmp.Height)"
        $bmp.Dispose()
    } catch {
        Write-Host "$($f.Name): error reading"
    }
}
