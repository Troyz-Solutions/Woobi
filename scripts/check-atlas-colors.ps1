Add-Type -AssemblyName System.Drawing
$file = 's:/Fashion_App/atlas_extracted.jpg'
$bmp = [System.Drawing.Bitmap]::FromFile($file)
Write-Host "Atlas: $($bmp.Width) x $($bmp.Height)"

# Sample several points
$pts = @(
  @{x=1024; y=1024; label="Center (0.5, 0.5)"},
  @{x=512; y=512; label="Top-Left (0.25, 0.25)"},
  @{x=1536; y=512; label="Top-Right (0.75, 0.25)"},
  @{x=512; y=1536; label="Bottom-Left (0.25, 0.75)"},
  @{x=1536; y=1536; label="Bottom-Right (0.75, 0.75)"}
)
foreach ($p in $pts) {
  $c = $bmp.GetPixel($p.x, $p.y)
  Write-Host "$($p.label) -> RGB($($c.R), $($c.G), $($c.B))"
}
$bmp.Dispose()
