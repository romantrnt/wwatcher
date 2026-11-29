param([Parameter(Mandatory=$true)][string]$Application)
$ErrorActionPreference='Stop'
$Root=Split-Path -Parent $PSScriptRoot
$Out=Join-Path $Root 'dist/native/qt-windows-check'
New-Item -ItemType Directory -Force $Out | Out-Null
Add-Type -AssemblyName System.Drawing,System.Windows.Forms
Add-Type @'
using System; using System.Runtime.InteropServices;
public class NativeWindow {
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int z,bool r);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e);
}
'@
[NativeWindow]::SetProcessDPIAware() | Out-Null
function Click([int]$x,[int]$y){[NativeWindow]::SetCursorPos($x,$y)|Out-Null;[NativeWindow]::mouse_event(2,0,0,0,[UIntPtr]::Zero);[NativeWindow]::mouse_event(4,0,0,0,[UIntPtr]::Zero)}
function State { $s=& node "$Root/scripts/native-qt-inspect.mjs"; if($LASTEXITCODE -eq 0){return $s|ConvertFrom-Json};return $null }
function HeaderHash {
 $b=New-Object Drawing.Bitmap 300,42;$g=[Drawing.Graphics]::FromImage($b);$g.CopyFromScreen(208,60,0,0,$b.Size)
 $stream=New-Object System.IO.MemoryStream;$b.Save($stream,[Drawing.Imaging.ImageFormat]::Png);$hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream.ToArray()));$stream.Dispose();$g.Dispose();$b.Dispose();return $hash
}
function Capture([string]$Name){$b=New-Object Drawing.Bitmap 800,600;$g=[Drawing.Graphics]::FromImage($b);$g.CopyFromScreen(0,0,0,0,$b.Size);$b.Save((Join-Path $Out $Name));$g.Dispose();$b.Dispose()}
$env:HOST='127.0.0.1';$env:PORT='19846'
$env:QT_FORCE_STDERR_LOGGING='1'
$env:QTWEBENGINE_REMOTE_DEBUGGING='127.0.0.1:19860';$env:QT_SCALE_FACTOR='1';$env:QT_ENABLE_HIGHDPI_SCALING='0'
$server=$null;$app=$null
try {
 $server=Start-Process node -ArgumentList 'server/index.mjs' -WorkingDirectory $Root -PassThru -RedirectStandardOutput "$Out/server.log" -RedirectStandardError "$Out/server-error.log"
 $deadline=(Get-Date).AddSeconds(15)
 do {try{$r=Invoke-WebRequest http://127.0.0.1:19846/ -TimeoutSec 1;if($r.StatusCode -eq 200){break}}catch{};Start-Sleep -Milliseconds 300}while((Get-Date)-lt $deadline)
 $profile=Join-Path $env:RUNNER_TEMP 'wwatcher-native-window-profile'
 New-Item -ItemType Directory -Force $profile|Out-Null
 if(!(Test-Path "$profile/server.json")){'{"uiLanguage":"en","uiThemeMode":"system","uiMotion":false}'|Set-Content "$profile/server.json"}
 $app=Start-Process $Application -ArgumentList '--profile',"`"$profile`"",'--server','http://127.0.0.1:19846/' -PassThru -RedirectStandardOutput "$Out/application.log" -RedirectStandardError "$Out/application-error.log"
 $deadline=(Get-Date).AddSeconds(25)
 do {$app.Refresh();if($app.HasExited){throw "Native EXE exited $($app.ExitCode)"};$s=State;if($s.attached -and $app.MainWindowHandle -ne 0){break};Start-Sleep -Milliseconds 300}while((Get-Date)-lt $deadline)
 if(!$s.attached){throw 'Native engine failed to attach'}
 [NativeWindow]::MoveWindow($app.MainWindowHandle,0,0,800,600,$true)|Out-Null
 [NativeWindow]::SetForegroundWindow($app.MainWindowHandle)|Out-Null
 Start-Sleep -Milliseconds 600
 Capture 'native-home.png'
 Click 300 182
 Start-Sleep -Milliseconds 400
 Click 430 365
 [Windows.Forms.SendKeys]::SendWait('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4')
 Click 310 427
 $deadline=(Get-Date).AddSeconds(20)
 do {$s=State;if($s.route -eq 'room' -and $s.transport.ready){break};Start-Sleep -Milliseconds 400}while((Get-Date)-lt $deadline)
 Capture 'native-source.png'
 Click 34 568
 $deadline=(Get-Date).AddSeconds(12)
 do {$s=State;if($s.media.frames -gt 5 -and $s.media.position -gt .2){break};Start-Sleep -Milliseconds 400}while((Get-Date)-lt $deadline)
 $s|ConvertTo-Json -Depth 8|Set-Content "$Out/result.json"
 Capture 'native-video.png'
 if(!($s.media.frames -gt 5 -and $s.media.position -gt .2)){throw 'Native Windows video did not decode after ordinary Create/Play gestures'}
 # One focused modal check on the installed native runtime; the media element must survive.
 if(!$s.transport.playing){Click 34 568;Start-Sleep -Milliseconds 200}
 & node "$Root/scripts/native-qt-inspect.mjs" --mark | Out-Null
 $headerBefore=HeaderHash
 Click 95 436
 Start-Sleep -Milliseconds 250
 Capture 'native-leave-open.png'
 [Windows.Forms.SendKeys]::SendWait('^k')
 [Windows.Forms.SendKeys]::SendWait('f')
 Start-Sleep -Milliseconds 100
 [Windows.Forms.SendKeys]::SendWait('{ESC}')
 Start-Sleep -Milliseconds 300
 $after=State
 Capture 'native-leave-return.png'
 if(!$after.media.sameVideo -or $after.media.frames -lt $s.media.frames -or !$after.transport.ready){throw 'Leave dialog reset or lost the media stage'}
 if((HeaderHash) -ne $headerBefore){throw 'A shortcut behind the dialog changed the native page/window'}
 if([NativeWindow]::GetForegroundWindow() -ne $app.MainWindowHandle){throw 'Native focus did not return after Esc'}
 $after|ConvertTo-Json -Depth 8|Set-Content "$Out/modal-result.json"
 Click 776 24
 if (!$app.WaitForExit(5000)) { throw "Native close button did not close the application" }
 Write-Output 'PASS: native Windows EXE opened, created a room and decoded direct MP4 via native gestures.'
} finally {
 if($app){$app.Refresh();if(!$app.HasExited){taskkill /PID $app.Id /T /F | Out-Null}}
 if($server -and !$server.HasExited){Stop-Process -Id $server.Id -Force}
}
