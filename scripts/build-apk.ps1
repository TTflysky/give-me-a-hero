# 三国点将录 —— 一键重建 APK
# 用法: powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
$ErrorActionPreference = 'Stop'

$App      = Split-Path -Parent $PSScriptRoot
$Proj     = 'D:\sanguodraw-android'
$Sdk      = 'D:\android-sdk'
$Bt       = Join-Path $Sdk 'build-tools\35.0.0'
$AndroidJar = Join-Path $Sdk 'platforms\android-35\android.jar'
$Build    = Join-Path $Proj 'build'
$Www      = Join-Path $Proj 'assets\www'

if (-not (Test-Path $Proj)) { throw "安卓工程不存在: $Proj" }
New-Item -ItemType Directory -Path $Build -Force | Out-Null

Write-Host '[1/6] sync web assets...' -ForegroundColor Cyan
New-Item -ItemType Directory -Path $Www -Force | Out-Null
foreach ($f in @('index.html','app.js','styles.css','theme-ornate.css','sw.js','manifest.webmanifest')) {
    Copy-Item -LiteralPath (Join-Path $App $f) -Destination $Www -Force
}
robocopy (Join-Path $App 'assets') (Join-Path $Www 'assets') /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw '资源同步失败' }

Write-Host '[2/6] aapt2 compile...' -ForegroundColor Cyan
& (Join-Path $Bt 'aapt2.exe') compile --dir (Join-Path $Proj 'res') -o (Join-Path $Build 'resources.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

# -A 指向空目录：本机 aapt2 打包 assets 时会把路径压平成 assets/，必须禁止它接管，
# 资源统一由第 4 步手工写入正斜杠路径。
$emptyAssets = 'D:\sanguodraw-android\build\empty-assets'
if (-not (Test-Path $emptyAssets)) { New-Item -ItemType Directory -Path $emptyAssets -Force | Out-Null }
& (Join-Path $Bt 'aapt2.exe') link -o (Join-Path $Build 'unsigned.apk') -I $AndroidJar `
    --manifest (Join-Path $Proj 'AndroidManifest.xml') `
    -R (Join-Path $Build 'resources.zip') --java (Join-Path $Build 'gen') `
    --auto-add-overlay -A $emptyAssets
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[3/6] javac + d8...' -ForegroundColor Cyan
$sources = @(
    (Join-Path $Build 'gen\com\codex\sanguodraw\R.java'),
    (Join-Path $Proj 'java\com\codex\sanguodraw\MainActivity.java')
)
& javac -source 8 -target 8 -encoding UTF-8 -bootclasspath $AndroidJar -d (Join-Path $Build 'classes') $sources
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

$classes = Get-ChildItem (Join-Path $Build 'classes') -Recurse -Filter '*.class' | ForEach-Object { $_.FullName }
& (Join-Path $Bt 'd8.bat') --release --lib $AndroidJar --output (Join-Path $Build 'dex') $classes
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '[4/6] inject dex + assets (forward-slash paths)...' -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression.FileSystem
$apk = Join-Path $Build 'unsigned.apk'
$zip = [System.IO.Compression.ZipFile]::Open($apk, 'Update')
try {
    $dex = Join-Path $Build 'dex\classes.dex'
    $e = $zip.CreateEntry('classes.dex', [System.IO.Compression.CompressionLevel]::Optimal)
    $s = $e.Open(); $b = [System.IO.File]::ReadAllBytes($dex); $s.Write($b, 0, $b.Length); $s.Dispose()

    $assetsRoot = Join-Path $Proj 'assets'
    Get-ChildItem -LiteralPath (Join-Path $assetsRoot 'www') -Recurse -File | ForEach-Object {
        # 关键：Windows 反斜杠必须转成正斜杠，否则 WebView 找不到 index.html（曾导致启动崩溃）
        $relative = $_.FullName.Substring($assetsRoot.Length + 1).Replace('\', '/')
        $entry = $zip.CreateEntry('assets/' + $relative, [System.IO.Compression.CompressionLevel]::Optimal)
        $es = $entry.Open(); $fs = [System.IO.File]::OpenRead($_.FullName); $fs.CopyTo($es); $fs.Dispose(); $es.Dispose()
    }
} finally { $zip.Dispose() }

Write-Host '[5/6] zipalign + sign...' -ForegroundColor Cyan
& (Join-Path $Bt 'zipalign.exe') -f 4 $apk (Join-Path $Build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

$ks  = Join-Path $Proj 'sanguodraw-debug.keystore'
$out = Join-Path $Proj 'SanguoDraw-debug.apk'
& (Join-Path $Bt 'apksigner.bat') sign --ks $ks --ks-key-alias sanguodraw --ks-pass pass:android --key-pass pass:android --out $out (Join-Path $Build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

Write-Host '[6/6] verify + copy back...' -ForegroundColor Cyan
& (Join-Path $Bt 'apksigner.bat') verify --verbose $out | Select-Object -First 4

$mirror = Join-Path $App 'android'
if (Test-Path $mirror) {
    try { Copy-Item -LiteralPath $out -Destination $mirror -Force -ErrorAction Stop }
    catch { Write-Host "[warn] APK 已生成，但回填工作区失败（文件被占用）: $mirror" -ForegroundColor Yellow }
}
$apkInfo = Get-Item -LiteralPath $out
Write-Host ("DONE: {0}  {1:N1} MB" -f $apkInfo.FullName, ($apkInfo.Length / 1MB)) -ForegroundColor Green
Write-Host 'install: D:\android-sdk\platform-tools\adb.exe install -r "D:\sanguodraw-android\SanguoDraw-debug.apk"' -ForegroundColor DarkGray
