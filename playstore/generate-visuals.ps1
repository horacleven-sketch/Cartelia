# Génère les visuels Play Store de Cartelia en PNG, sans dépendance externe.
# Exécution : powershell -ExecutionPolicy Bypass -File .\playstore\generate-visuals.ps1

Add-Type -AssemblyName System.Drawing

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$teal  = [System.Drawing.Color]::FromArgb(15, 61, 62)
$gold  = [System.Drawing.Color]::FromArgb(230, 184, 92)
$cream = [System.Drawing.Color]::FromArgb(253, 251, 247)
$white = [System.Drawing.Color]::White
$ink   = [System.Drawing.Color]::FromArgb(28, 45, 46)
$muted = [System.Drawing.Color]::FromArgb(110, 130, 130)
$pale  = [System.Drawing.Color]::FromArgb(240, 235, 225)

function New-Canvas($w, $h, $color) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear($color)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  return @{ Bmp = $bmp; G = $g }
}

function Fill-Rect($g, $x, $y, $w, $h, $color) {
  $brush = New-Object System.Drawing.SolidBrush($color)
  $g.FillRectangle($brush, [single]$x, [single]$y, [single]$w, [single]$h)
  $brush.Dispose()
}

function Outline-Rect($g, $x, $y, $w, $h, $color, $width) {
  $pen = New-Object System.Drawing.Pen($color, [single]$width)
  $g.DrawRectangle($pen, [single]$x, [single]$y, [single]$w, [single]$h)
  $pen.Dispose()
}

function Fill-Ellipse($g, $x, $y, $w, $h, $color) {
  $brush = New-Object System.Drawing.SolidBrush($color)
  $g.FillEllipse($brush, [single]$x, [single]$y, [single]$w, [single]$h)
  $brush.Dispose()
}

function Line($g, $x1, $y1, $x2, $y2, $color, $width) {
  $pen = New-Object System.Drawing.Pen($color, [single]$width)
  $g.DrawLine($pen, [single]$x1, [single]$y1, [single]$x2, [single]$y2)
  $pen.Dispose()
}

function Text-At($g, $text, $x, $y, $size, $color, $bold) {
  $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
  $font = New-Object System.Drawing.Font('Segoe UI', [single]$size, $style)
  $brush = New-Object System.Drawing.SolidBrush($color)
  $g.DrawString($text, $font, $brush, [single]$x, [single]$y)
  $font.Dispose(); $brush.Dispose()
}

function Text-Center($g, $text, $x, $y, $w, $h, $size, $color, $bold) {
  $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
  $font = New-Object System.Drawing.Font('Segoe UI', [single]$size, $style)
  $brush = New-Object System.Drawing.SolidBrush($color)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF([single]$x, [single]$y, [single]$w, [single]$h)
  $g.DrawString($text, $font, $brush, $rect, $sf)
  $font.Dispose(); $brush.Dispose(); $sf.Dispose()
}

function Save-Canvas($c, $name) {
  $path = Join-Path $dir $name
  $c.Bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $c.G.Dispose(); $c.Bmp.Dispose()
  Write-Host "OK $path"
}

# 1. Icône 512 x 512
$c = New-Canvas 512 512 $teal
Outline-Rect $c.G 96 160 320 200 $gold 22
Line $c.G 96 178 256 292 $gold 22
Line $c.G 416 178 256 292 $gold 22
Fill-Ellipse $c.G 236 276 40 40 $gold
Save-Canvas $c 'icon-512.png'

# 1b. Icônes PWA / iOS
$c = New-Canvas 180 180 $teal
Outline-Rect $c.G 34 56 112 70 $gold 8
Line $c.G 34 63 90 101 $gold 8
Line $c.G 146 63 90 101 $gold 8
Fill-Ellipse $c.G 82 97 16 16 $gold
Save-Canvas $c '../apple-touch-icon.png'

$c = New-Canvas 192 192 $teal
Outline-Rect $c.G 36 60 120 75 $gold 9
Line $c.G 36 67 96 108 $gold 9
Line $c.G 156 67 96 108 $gold 9
Fill-Ellipse $c.G 88 104 17 17 $gold
Save-Canvas $c '../icon-192.png'

$c = New-Canvas 512 512 $teal
Outline-Rect $c.G 130 190 252 157 $gold 18
Line $c.G 130 205 256 273 $gold 18
Line $c.G 382 205 256 273 $gold 18
Fill-Ellipse $c.G 236 260 40 40 $gold
Save-Canvas $c 'icon-maskable-512.png'

# 2. Bannière 1024 x 500
$c = New-Canvas 1024 500 $teal
Fill-Rect $c.G 0 0 18 500 $gold
Fill-Rect $c.G 80 80 340 340 $cream
Outline-Rect $c.G 80 80 340 340 $gold 10
Fill-Rect $c.G 120 130 260 14 $gold
Fill-Rect $c.G 120 175 220 10 $pale
Fill-Rect $c.G 120 200 240 10 $pale
Fill-Rect $c.G 120 225 180 10 $pale
Text-At $c.G 'Cartelia' 480 140 86 $gold $true
Text-At $c.G 'La carte parfaite, en 2 minutes' 485 250 34 $white $false
Text-At $c.G 'Cartes digitales et imprimees' 485 315 26 $pale $false
Outline-Rect $c.G 485 380 300 62 $gold 4
Text-Center $c.G 'Paiement par carte securise' 485 380 300 62 24 $gold $false
Save-Canvas $c 'feature-graphic.png'

# 3. Capture editeur 1080 x 1920
$c = New-Canvas 1080 1920 $cream
Fill-Rect $c.G 0 0 1080 180 $teal
Text-At $c.G 'Cartelia' 60 45 58 $white $true
Text-At $c.G 'Editeur de carte' 62 118 30 $gold $false
Fill-Rect $c.G 70 250 940 650 $white
Outline-Rect $c.G 70 250 940 650 $gold 12
Text-Center $c.G 'Joyeux Noel' 120 390 840 140 84 $teal $true
Text-Center $c.G 'Une carte pour dire merci' 120 550 840 70 38 $ink $false
Text-Center $c.G 'Avec toute mon affection' 120 640 840 60 30 $muted $false
Fill-Ellipse $c.G 470 770 140 10 $gold
Text-At $c.G 'Couleurs' 90 960 34 $ink $true
$swatches = @($teal, $gold, [System.Drawing.Color]::FromArgb(190, 80, 80), [System.Drawing.Color]::FromArgb(80, 130, 170), [System.Drawing.Color]::FromArgb(100, 150, 110))
for ($i = 0; $i -lt $swatches.Count; $i++) { Fill-Ellipse $c.G (90 + $i * 90) 1020 64 64 $swatches[$i] }
Text-At $c.G 'Polices' 90 1130 34 $ink $true
Outline-Rect $c.G 90 1190 400 90 $pale 3
Text-Center $c.G 'Classique' 90 1190 400 90 34 $ink $false
Outline-Rect $c.G 520 1190 400 90 $teal 4
Text-Center $c.G 'Elegant' 520 1190 400 90 34 $teal $true
Outline-Rect $c.G 90 1490 900 120 $teal 5
Text-Center $c.G 'Exporter en PNG' 90 1490 900 120 42 $teal $true
Fill-Rect $c.G 90 1650 900 130 $teal
Text-Center $c.G 'Ajouter au panier' 90 1650 900 130 46 $white $true
Save-Canvas $c 'screenshot-editor.png'

# 4. Capture paiement 1080 x 1920
$c = New-Canvas 1080 1920 $cream
Fill-Rect $c.G 0 0 1080 180 $teal
Text-At $c.G 'Panier' 60 50 58 $white $true
Text-At $c.G 'Commande' 62 120 30 $gold $false
Text-At $c.G '2 cartes' 80 250 44 $ink $true
Text-At $c.G 'Total : 7,80 EUR' 80 315 42 $gold $true
Text-At $c.G 'Moyen de paiement' 80 420 34 $ink $true
Fill-Rect $c.G 80 480 920 130 $white
Outline-Rect $c.G 80 480 920 130 $teal 6
Fill-Ellipse $c.G 115 525 40 40 $teal
Text-At $c.G 'Carte bancaire' 180 515 40 $ink $true
Text-At $c.G 'Via Stripe' 180 560 26 $muted $false
Fill-Rect $c.G 80 650 920 130 $white
Outline-Rect $c.G 80 650 920 130 $pale 4
Fill-Ellipse $c.G 115 695 40 40 $pale
Text-At $c.G 'Mobile Money (option)' 180 685 36 $muted $false
Text-At $c.G 'MTN / Orange / Wave' 180 730 26 $muted $false
Text-At $c.G 'Votre e-mail' 80 830 30 $ink $true
Fill-Rect $c.G 80 880 920 110 $white
Outline-Rect $c.G 80 880 920 110 $pale 4
Text-At $c.G 'vous@exemple.fr' 110 910 34 $muted $false
Text-At $c.G 'Livraison' 80 1040 30 $ink $true
Fill-Rect $c.G 80 1090 920 110 $white
Outline-Rect $c.G 80 1090 920 110 $pale 4
Text-At $c.G 'Adresse de livraison' 110 1120 34 $muted $false
Fill-Rect $c.G 80 1250 920 120 $pale
Text-Center $c.G 'Paiement securise - aucune donnee bancaire conservee ici' 100 1250 880 120 28 $teal $false
Fill-Rect $c.G 80 1650 920 130 $teal
Text-Center $c.G 'Payer avec Stripe' 80 1650 920 130 48 $white $true
Save-Canvas $c 'screenshot-paiement.png'

# 5. Visuels App Store
function Save-Canvas-Sub($c, $folder, $name) {
  $d = Join-Path $dir $folder
  New-Item -ItemType Directory -Force -Path $d | Out-Null
  $p = Join-Path $d $name
  $c.Bmp.Save($p, [System.Drawing.Imaging.ImageFormat]::Png)
  $c.G.Dispose(); $c.Bmp.Dispose()
  Write-Host "OK $p"
}

$c = New-Canvas 1024 1024 $teal
Outline-Rect $c.G 192 320 640 400 $gold 44
Line $c.G 192 356 512 584 $gold 44
Line $c.G 832 356 512 584 $gold 44
Fill-Ellipse $c.G 472 552 80 80 $gold
Save-Canvas-Sub $c '../appstore' 'app-icon-1024.png'

function Scale-Screenshot($sourceName, $targetName) {
  $src = [System.Drawing.Image]::FromFile((Join-Path $dir $sourceName))
  $c = New-Canvas 1290 2796 $cream
  $h = [int]($src.Height * 1290 / $src.Width)
  $c.G.DrawImage($src, 0, [int]((2796 - $h) / 2), 1290, $h)
  $src.Dispose()
  Save-Canvas-Sub $c '../appstore' $targetName
}
Scale-Screenshot 'screenshot-editor.png' 'screenshot-editor-69.png'
Scale-Screenshot 'screenshot-paiement.png' 'screenshot-paiement-69.png'
