# Passe Cartelia du mode demo au mode reel.
# A utiliser APRES le deploiement Vercel et l'ajout des variables d'environnement.
# Execution : powershell -ExecutionPolicy Bypass -File .\switch-to-production.ps1

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$domain = Read-Host "URL Vercel (ex: https://cartelia-xxx.vercel.app)"
$domain = $domain.Trim().TrimEnd('/')

if ($domain -notmatch '^https://') {
  Write-Host "L'URL doit commencer par https://" -ForegroundColor Red
  exit 1
}

$print = Read-Host "Impression activee (Supabase et Gelato configures) ? (o/n)"
$enablePrint = ($print -match '^(o|oui|y|yes)$')

if ($enablePrint) {
  $uploadUrl = "$domain/api/upload-artwork"
  $fulfillUrl = "$domain/api/fulfill-order"
} else {
  $uploadUrl = ""
  $fulfillUrl = ""
}

$config = @"
/* Configuration Cartelia - mode reel.
   Les cles secretes restent sur Vercel, jamais dans ce fichier. */
window.CARTELIA_CONFIG = {
  checkoutEndpoint: "$domain/api/create-checkout-session",
  uploadEndpoint: "$uploadUrl",
  fulfillEndpoint: "$fulfillUrl",
  momoEndpoint: "",
  momoStatusEndpoint: "",
  momoCurrency: "EUR",
  stripePublishableKey: "",
  siteUrl: "$domain"
};
"@

$configPath = Join-Path $root 'config.js'
$encoding = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($configPath, $config, $encoding)

$indexPath = Join-Path $root 'index.html'
$html = [System.IO.File]::ReadAllText($indexPath)
$html = $html -replace 'https://cartelia\.vercel\.app/playstore/feature-graphic\.png', ($domain + '/playstore/feature-graphic.png')
[System.IO.File]::WriteAllText($indexPath, $html, $encoding)

Write-Host ""
Write-Host "Configuration reel ecrite dans config.js" -ForegroundColor Green
Write-Host "Bandeau demo masque, bouton 'Payer maintenant' active." -ForegroundColor Green
if (-not $enablePrint) {
  Write-Host "Impression non activee : reponds 'o' plus tard pour la carte imprimee." -ForegroundColor Yellow
}
Write-Host ""
Write-Host "Rappel : KKIAPAY_PUBLIC_KEY, KKIAPAY_PRIVATE_KEY, KKIAPAY_SECRET, KKIAPAY_SANDBOX et PUBLIC_SITE_URL doivent etre dans Vercel, puis redeploier."
Write-Host "Puis : git add config.js index.html && git commit && git push"
