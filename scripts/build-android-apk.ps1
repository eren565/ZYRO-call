param(
  [switch]$SkipPrebuild
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot

# 1. Resolve Android SDK location cleanly
$SdkPath = @(
  $env:ANDROID_HOME,
  $env:ANDROID_SDK_ROOT,
  (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $SdkPath) {
  throw 'Android SDK not found. Set ANDROID_HOME or install Android SDK under LocalAppData\Android\Sdk.'
}
$env:ANDROID_HOME = $SdkPath
$env:ANDROID_SDK_ROOT = $SdkPath

# 2. Resolve JDK 17 cleanly
if (-not $env:JAVA_HOME -or -not (Test-Path $env:JAVA_HOME)) {
  $Jdk17 = Get-ChildItem 'C:\Program Files\Eclipse Adoptium\jdk-17*' -Directory -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
  if (-not $Jdk17) {
    $Jdk17 = Get-ChildItem 'C:\Program Files\Java\jdk-17*' -Directory -ErrorAction SilentlyContinue |
      Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
  }
  if ($Jdk17) {
    $env:JAVA_HOME = $Jdk17
  }
}

Push-Location $ProjectRoot
try {
  if (-not $SkipPrebuild) {
    Write-Host 'Prebuilding ZYRO Android project...'
    npx expo prebuild --platform android --clean --no-install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }

  # Write android/local.properties after prebuild so Gradle always finds Android SDK
  $EscapedSdk = $SdkPath -replace '\\', '\\'
  Set-Content -Path (Join-Path $ProjectRoot 'android\local.properties') -Value "sdk.dir=$EscapedSdk" -Encoding ASCII

  # Pick short CMake staging directory on D:\ (or C:\) so Windows Ninja avoids 260-char path errors,
  # while running Gradle directly from $ProjectRoot\android so NativeWind/Metro resolves tailwind.config.js properly.
  $StagingRoot = if (Test-Path 'D:\') { 'D:/z' } else { 'C:/z' }
  $TempDir = Join-Path $env:TEMP 'zyro-gradle-cmake'
  New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
  New-Item -ItemType Directory -Force -Path $StagingRoot | Out-Null

  $InitScript = Join-Path $TempDir 'cmake-short-paths.gradle'
  @"
allprojects { proj ->
    ['com.android.application', 'com.android.library'].each { pluginId ->
        proj.plugins.withId(pluginId) {
            def androidExt = proj.extensions.findByName("android")
            if (androidExt != null) {
                def slug = Integer.toHexString(proj.path.hashCode()).take(6)
                androidExt.externalNativeBuild {
                    cmake {
                        buildStagingDirectory = new File("$StagingRoot/" + slug)
                    }
                }
                androidExt.defaultConfig {
                    externalNativeBuild {
                        cmake {
                            arguments "-DCMAKE_OBJECT_PATH_MAX=250"
                        }
                    }
                }
            }
        }
    }
}
"@ | Set-Content -Path $InitScript -Encoding ASCII

  $AndroidDir = Join-Path $ProjectRoot 'android'
  try {
    Set-Location $AndroidDir
    Write-Host "Building release APK from $AndroidDir..."
    & .\gradlew.bat assembleRelease --init-script "$InitScript" -PreactNativeArchitectures="arm64-v8a" -x lintVitalAnalyzeRelease --parallel --build-cache
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  } finally {
    Set-Location $ProjectRoot
    if (Test-Path $StagingRoot) {
      Remove-Item -Recurse -Force $StagingRoot -ErrorAction SilentlyContinue
    }
  }

  $BuiltApk = Join-Path $ProjectRoot 'android\app\build\outputs\apk\release\app-release.apk'
  if (-not (Test-Path $BuiltApk)) {
    throw "Expected APK not found at $BuiltApk"
  }

  # Verify compiled NativeWind CSS is actually present inside the APK bundle
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($BuiltApk)
  $bundleEntry = $zip.GetEntry('assets/index.android.bundle')
  if (-not $bundleEntry) {
    $zip.Dispose()
    throw 'assets/index.android.bundle missing from built APK!'
  }
  $ms = New-Object System.IO.MemoryStream
  $s = $bundleEntry.Open()
  $s.CopyTo($ms)
  $s.Dispose()
  $zip.Dispose()
  $bundleStr = [System.Text.Encoding]::GetEncoding('ISO-8859-1').GetString($ms.ToArray())
  if (-not $bundleStr.Contains('17181d')) {
    throw 'NativeWind compiled CSS (e.g. #17181d) is missing from assets/index.android.bundle!'
  }
  Write-Host "Verified NativeWind CSS inside bundle ($($ms.Length) bytes)."

  $DestApk = Join-Path $ProjectRoot 'ZYRO-v1.0.0.apk'
  Copy-Item -Force $BuiltApk $DestApk
  Write-Host "APK ready: $DestApk"
} finally {
  Pop-Location
}
