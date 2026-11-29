param([Parameter(Mandatory=$true)][string]$QtPrefix)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$Root = Split-Path -Parent $PSScriptRoot
$Build = Join-Path $Root 'dist/native/qt-windows-build'
$Output = Join-Path $Root 'dist/native/qt-windows'
$Sdk = Join-Path $env:RUNNER_TEMP 'wwatcher-webview2-sdk-1.0.2903.40'
if (!(Test-Path "$Sdk/build/native/include/WebView2.h")) {
 $Package = "$Sdk.zip"
 Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $Package
 if ((Get-FileHash $Package -Algorithm SHA256).Hash.ToLower() -ne 'ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74') { throw 'WebView2 SDK checksum mismatch' }
 Expand-Archive $Package -DestinationPath $Sdk -Force
}
cmake -S "$Root/native/qt" -B $Build -G 'Visual Studio 17 2022' -A x64 "-DCMAKE_PREFIX_PATH=$QtPrefix" "-DWEBVIEW2_SDK=$Sdk" -DWWATCHER_UPDATE_CHECK=ON
cmake --build $Build --config Release --parallel 2
New-Item -ItemType Directory -Force $Output | Out-Null
Copy-Item "$Build/Release/wwatcher-qt.exe" "$Output/wwatcher.exe"
& "$QtPrefix/bin/windeployqt.exe" --release --qmldir "$Root/native/qt/qml" --dir $Output "$Output/wwatcher.exe"
if (!(Test-Path "$Output/qml/QtQuick/qmldir")) { throw "Missing Qt Quick runtime" }
Copy-Item "$Root/native/qt/assets/OFL-cjk.txt" $Output
Copy-Item "$Root/native/qt/THIRD-PARTY.md" $Output
New-Item -ItemType Directory -Force "$Output/licenses" | Out-Null
Copy-Item "$Root/public/fonts/OFL-Onest.txt" "$Output/licenses/OFL-Onest.txt"
if(Test-Path "$QtPrefix/licenses"){Copy-Item "$QtPrefix/licenses" "$Output/licenses/Qt" -Recurse -Force}
if(Test-Path "$Sdk/LICENSE.txt"){Copy-Item "$Sdk/LICENSE.txt" "$Output/WebView2-SDK-LICENSE.txt"}
Get-FileHash "$Output/wwatcher.exe" -Algorithm SHA256
