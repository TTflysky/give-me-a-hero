param(
    [int]$VersionCode = 17,
    [string]$VersionName = '1.3.7',
    [string]$Notes = '修复十连结果页黑块与频闪；降低结果页合成开销；下移武将录遮罩露出立绘'
)
$ErrorActionPreference = 'Stop'
$App = Split-Path -Parent $PSScriptRoot
$UpdateDir = Join-Path $App 'update'
New-Item -ItemType Directory -Path $UpdateDir -Force | Out-Null
$ZipPath = Join-Path $UpdateDir 'web-update.zip'
if (Test-Path $ZipPath) { Remove-Item -LiteralPath $ZipPath -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    $files = @('index.html','app.js','styles.css','theme-ornate.css','sw.js','manifest.webmanifest')
    foreach ($name in $files) {
        $entry = $zip.CreateEntry($name, [System.IO.Compression.CompressionLevel]::Optimal)
        $output = $entry.Open()
        $input = [System.IO.File]::OpenRead((Join-Path $App $name))
        $input.CopyTo($output)
        $input.Dispose()
        $output.Dispose()
    }
} finally {
    $zip.Dispose()
}

$hash = (Get-FileHash -LiteralPath $ZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
$manifest = [ordered]@{
    versionCode = $VersionCode
    versionName = $VersionName
    minAppVersionCode = 15
    publishedAt = (Get-Date).ToUniversalTime().ToString('o')
    zipUrl = 'https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/web-update.zip'
    sha256 = $hash
    notes = $Notes
}
$json = $manifest | ConvertTo-Json -Depth 4
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $UpdateDir 'update.json'), $json, $utf8)
Write-Host "Hot update built: $ZipPath" -ForegroundColor Green
Write-Host "Version: $VersionName ($VersionCode)" -ForegroundColor Green
Write-Host "SHA256: $hash" -ForegroundColor DarkGray
