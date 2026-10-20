# 三国点将录 / 给我一个英雄吧 —— 一键重建 APK
# 用法: powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
$ErrorActionPreference = 'Stop'

$App = Split-Path -Parent $PSScriptRoot
$SourceProj = Join-Path $App 'android'
# aapt2 无法可靠处理含中文/空格的工作区路径，构建统一同步到 ASCII staging。
$Proj = 'D:\sanguodraw-build'
$Sdk = 'D:\android-sdk'
$Bt = Join-Path $Sdk 'build-tools\35.0.0'
$AndroidJar = Join-Path $Sdk 'platforms\android-35\android.jar'
$Build = Join-Path $Proj 'build'
$Www = Join-Path $Proj 'assets\www'
$Dist = Join-Path $App 'dist'

if (-not (Test-Path $SourceProj)) { throw "安卓源码不存在: $SourceProj" }
if (-not (Test-Path $AndroidJar)) { throw "Android SDK 不存在: $Sdk" }
New-Item -ItemType Directory -Path $Proj -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $SourceProj 'AndroidManifest.xml') -Destination $Proj -Force
robocopy (Join-Path $SourceProj 'res') (Join-Path $Proj 'res') /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'Android 资源同步失败' }
robocopy (Join-Path $SourceProj 'java') (Join-Path $Proj 'java') /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'Android Java 同步失败' }
$sourceKey = Join-Path $SourceProj 'sanguodraw-debug.keystore'
if (Test-Path $sourceKey) { Copy-Item -LiteralPath $sourceKey -Destination (Join-Path $Proj 'sanguodraw-debug.keystore') -Force }
New-Item -ItemType Directory -Path $Build -Force | Out-Null
New-Item -ItemType Directory -Path $Dist -Force | Out-Null

$manifestXml = [xml](Get-Content -Raw -Encoding UTF8 (Join-Path $SourceProj 'AndroidManifest.xml'))
$versionName = $manifestXml.manifest.versionName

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

$emptyAssets = Join-Path $Build 'empty-assets'
if (-not (Test-Path $emptyAssets)) { New-Item -ItemType Directory -Path $emptyAssets -Force | Out-Null }
& (Join-Path $Bt 'aapt2.exe') link -o (Join-Path $Build 'unsigned.apk') -I $AndroidJar `
    --manifest (Join-Path $Proj 'AndroidManifest.xml') `
    -R (Join-Path $Build 'resources.zip') --java (Join-Path $Build 'gen') `
    --auto-add-overlay -A $emptyAssets
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[3/6] javac + d8...' -ForegroundColor Cyan
$javaRoot = Join-Path $Proj 'java\com\codex\sanguodraw'
$sources = @(
    (Join-Path $Build 'gen\com\codex\sanguodraw\R.java'),
    (Join-Path $javaRoot 'MainActivity.java'),
    (Join-Path $javaRoot 'HotUpdateManager.java')
)
& javac -source 8 -target 8 -encoding UTF-8 -bootclasspath $AndroidJar -d (Join-Path $Build 'classes') $sources
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

$classes = Get-ChildItem (Join-Path $Build 'classes') -Recurse -Filter '*.class' | ForEach-Object { $_.FullName }
New-Item -ItemType Directory -Path (Join-Path $Build 'dex') -Force | Out-Null
& (Join-Path $Bt 'd8.bat') --release --lib $AndroidJar --output (Join-Path $Build 'dex') $classes
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '[4/6] inject dex + assets...' -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression.FileSystem
$apk = Join-Path $Build 'unsigned.apk'
$zip = [System.IO.Compression.ZipFile]::Open($apk, 'Update')
try {
    $dex = Join-Path $Build 'dex\classes.dex'
    $entry = $zip.CreateEntry('classes.dex', [System.IO.Compression.CompressionLevel]::Optimal)
    $stream = $entry.Open()
    $bytes = [System.IO.File]::ReadAllBytes($dex)
    $stream.Write($bytes, 0, $bytes.Length)
    $stream.Dispose()

    $assetsRoot = Join-Path $Proj 'assets'
    Get-ChildItem -LiteralPath (Join-Path $assetsRoot 'www') -Recurse -File | ForEach-Object {
        $relative = $_.FullName.Substring($assetsRoot.Length + 1).Replace('\', '/')
        $entry = $zip.CreateEntry('assets/' + $relative, [System.IO.Compression.CompressionLevel]::Optimal)
        $output = $entry.Open()
        $input = [System.IO.File]::OpenRead($_.FullName)
        $input.CopyTo($output)
        $input.Dispose()
        $output.Dispose()
    }
} finally {
    $zip.Dispose()
}

Write-Host '[5/6] zipalign + sign...' -ForegroundColor Cyan
& (Join-Path $Bt 'zipalign.exe') -f 4 $apk (Join-Path $Build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

$ks = Join-Path $Proj 'sanguodraw-debug.keystore'
if (-not (Test-Path $ks)) { throw "签名文件不存在: $ks" }
$out = Join-Path $Dist 'SanguoDraw-debug.apk'
$namedOut = Join-Path $Dist ("给我一个英雄吧-v{0}.apk" -f $versionName)
& (Join-Path $Bt 'apksigner.bat') sign --ks $ks --ks-key-alias sanguodraw --ks-pass pass:android --key-pass pass:android --out $out (Join-Path $Build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

Write-Host '[6/6] verify...' -ForegroundColor Cyan
& (Join-Path $Bt 'apksigner.bat') verify --verbose $out | Select-Object -First 4
Copy-Item -LiteralPath $out -Destination $namedOut -Force
$apkInfo = Get-Item -LiteralPath $out
Write-Host ("DONE: {0}  {1:N1} MB" -f $apkInfo.FullName, ($apkInfo.Length / 1MB)) -ForegroundColor Green
Write-Host ("INSTALL: D:\android-sdk\platform-tools\adb.exe install -r `"{0}`"" -f $namedOut) -ForegroundColor DarkGray
