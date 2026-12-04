Add-Type -AssemblyName System.Drawing

# Create 1024x1024 PBR shirt texture with authentic horizontal stripes and tailored placket/buttons
$tex = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($tex)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

# Colors from user photo
$cNavy = [System.Drawing.Color]::FromArgb(255, 26, 36, 52)
$cOlive = [System.Drawing.Color]::FromArgb(255, 54, 62, 48)
$cPlacket = [System.Drawing.Color]::FromArgb(255, 22, 30, 44)
$cButton = [System.Drawing.Color]::FromArgb(255, 220, 220, 220)

# Fill with alternating horizontal stripes (stripe height = 32px)
$stripeHeight = 32
for ($y = 0; $y -lt 1024; $y += $stripeHeight) {
    $brush = if ((($y / $stripeHeight) % 2) -eq 0) { New-Object System.Drawing.SolidBrush($cNavy) } else { New-Object System.Drawing.SolidBrush($cOlive) }
    $g.FillRectangle($brush, 0, $y, 1024, $stripeHeight)
    $brush.Dispose()
}

# Add subtle fabric weave texture overlay
$noisePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(18, 255, 255, 255), 1)
for ($y = 0; $y -lt 1024; $y += 4) {
    $g.DrawLine($noisePen, 0, $y, 1024, $y)
}
$noisePen.Dispose()

# Central tailored button placket down the front torso (U: 0.25 to 0.75, center at X=512)
$placketBrush = New-Object System.Drawing.SolidBrush($cPlacket)
$g.FillRectangle($placketBrush, 496, 60, 32, 900)
$placketBrush.Dispose()

$stitchPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 20, 20, 20), 1)
$g.DrawLine($stitchPen, 496, 60, 496, 960)
$g.DrawLine($stitchPen, 528, 60, 528, 960)
$stitchPen.Dispose()

# Pearlescent buttons down placket
$btnBrush = New-Object System.Drawing.SolidBrush($cButton)
$btnShadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(160, 10, 10, 15))
for ($by = 120; $by -le 900; $by += 90) {
    $g.FillEllipse($btnShadow, 507, $by + 1, 10, 10)
    $g.FillEllipse($btnBrush, 508, $by, 8, 8)
}
$btnBrush.Dispose()
$btnShadow.Dispose()

$g.Dispose()

$outPath = 's:/Fashion_App/test_tailored_stripe_texture.png'
$tex.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
Write-Host "Generated tailored PBR shirt texture: $outPath"
$tex.Dispose()
