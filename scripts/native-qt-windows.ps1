param([Parameter(Mandatory=$true)][string]$QtPrefix)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$Root = Split-Path -Parent $PSScriptRoot
$Build = Join-Path $Root 'dist/native/qt-windows-build'
$Output = Join-Path $Root 'dist/native/qt-windows'
cmake -S "$Root/native/qt" -B $Build -G 'Visual Studio 17 2022' -A x64 "-DCMAKE_PREFIX_PATH=$QtPrefix"
cmake --build $Build --config Release --parallel 2
New-Item -ItemType Directory -Force $Output | Out-Null
Copy-Item "$Build/Release/wwatcher-qt.exe" "$Output/wwatcher.exe"
& "$QtPrefix/bin/windeployqt.exe" --release --qmldir "$Root/native/qt" --dir $Output "$Output/wwatcher.exe"
if (!(Test-Path "$Output/qml/QtWebEngine/qmldir")) { throw "Missing QtWebEngine QML runtime" }
Copy-Item "$Root/native/qt/assets/OFL-cjk.txt" $Output
Get-FileHash "$Output/wwatcher.exe" -Algorithm SHA256
