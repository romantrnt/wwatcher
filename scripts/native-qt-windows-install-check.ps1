param([Parameter(Mandatory=$true)][string]$Installer)
$ErrorActionPreference='Stop'
$Root=Split-Path -Parent $PSScriptRoot
$Installed=Join-Path $env:LOCALAPPDATA 'Programs/wwatcher/0.3.0-rc.1/wwatcher.exe'
$Profile=Join-Path $env:APPDATA 'wwatcher/wwatcher-qt'
New-Item -ItemType Directory -Force $Profile|Out-Null
$Marker=Join-Path $Profile 'installer-acceptance-marker'
if(Test-Path $Marker){throw 'Acceptance marker already exists'}
try {
 [System.IO.File]::WriteAllText($Marker,'keep-this-profile')
 $process=Start-Process (Resolve-Path $Installer) -ArgumentList '/S' -PassThru
 if(!$process.WaitForExit(120000)){Stop-Process -Id $process.Id;throw 'Native installer timed out'}
 if($process.ExitCode -ne 0 -or !(Test-Path $Installed)){throw 'Native installer failed'}
 if([System.IO.File]::ReadAllText($Marker) -ne 'keep-this-profile'){throw 'Installer changed the profile'}
 if((Get-FileHash $Installed).Hash -ne (Get-FileHash "$Root/dist/native/qt-windows/wwatcher.exe").Hash){throw 'Installed executable hash differs'}
 Write-Output 'PASS: per-user Qt installer completed and preserved the profile.'
 & "$Root/scripts/native-qt-windows-check.ps1" -Application $Installed
}finally{Remove-Item $Marker -ErrorAction SilentlyContinue}
