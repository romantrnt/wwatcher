#!/usr/bin/env python3
"""Build a per-user NSIS installer for the native Qt runtime, without Electron."""
import argparse, os, subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--output',required=True);p.add_argument('--makensis',required=True);p.add_argument('--webview-bootstrapper',required=True);a=p.parse_args()
root=Path(__file__).resolve().parent.parent
source=Path(a.source).resolve();output=Path(a.output).resolve();bootstrap=Path(a.webview_bootstrapper).resolve()
if not (source/'wwatcher.exe').is_file() or not bootstrap.is_file():raise SystemExit('Qt runtime and verified Microsoft bootstrapper are required')
version='0.3.0-rc.1';output.parent.mkdir(parents=True,exist_ok=True)
def q(text):return str(text).replace('$','$$').replace('"','$\\"')
files=sorted(x for x in source.rglob('*') if x.is_file());directories=sorted({x.parent.relative_to(source) for x in files},key=lambda x:(len(x.parts),str(x)))
lines=[
'Unicode true','!include "MUI2.nsh"','Name "wwatcher"',f'OutFile "{q(output)}"','RequestExecutionLevel user',
f'InstallDir "$LOCALAPPDATA\\Programs\\wwatcher\\{version}"','SetCompressor /SOLID lzma',
f'!define MUI_ICON "{q(root/"native/desktop/icons/icon.ico")}"',f'!define MUI_UNICON "{q(root/"native/desktop/icons/icon.ico")}"',
'!define MUI_ABORTWARNING','!insertmacro MUI_PAGE_WELCOME','!insertmacro MUI_PAGE_INSTFILES','!define MUI_FINISHPAGE_RUN "$INSTDIR\\wwatcher.exe"','!define MUI_FINISHPAGE_RUN_NOTCHECKED','!insertmacro MUI_PAGE_FINISH','!insertmacro MUI_UNPAGE_CONFIRM','!insertmacro MUI_UNPAGE_INSTFILES','!insertmacro MUI_LANGUAGE "English"','!insertmacro MUI_LANGUAGE "Russian"','!insertmacro MUI_LANGUAGE "SimpChinese"',
'VIProductVersion "0.3.0.16"','VIAddVersionKey "ProductName" "wwatcher"','VIAddVersionKey "FileDescription" "wwatcher native Qt installer"','VIAddVersionKey "FileVersion" "0.3.0-rc.1"','VIAddVersionKey "LegalCopyright" "wwatcher contributors"',
'Section "wwatcher"','SetShellVarContext current','InitPluginsDir',f'File /oname=$PLUGINSDIR\\MicrosoftEdgeWebview2Setup.exe "{q(bootstrap)}"',
'ExecWait \'"$PLUGINSDIR\\MicrosoftEdgeWebview2Setup.exe" /silent /install\' $0'
]
for directory in directories:
 destination='$INSTDIR'+('\\'+str(directory).replace(os.sep,'\\') if str(directory)!='.' else '')
 lines.append(f'SetOutPath "{q(destination).replace("$$INSTDIR","$INSTDIR")}"')
 for file in files:
  if file.parent.relative_to(source)==directory:lines.append(f'File "{q(file)}"')
lines += ['SetOutPath "$INSTDIR"','WriteUninstaller "$INSTDIR\\uninstall.exe"','CreateDirectory "$SMPROGRAMS\\wwatcher"','CreateShortcut "$SMPROGRAMS\\wwatcher\\wwatcher.lnk" "$INSTDIR\\wwatcher.exe"','CreateShortcut "$DESKTOP\\wwatcher.lnk" "$INSTDIR\\wwatcher.exe"',f'WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\wwatcher-{version}" "DisplayName" "wwatcher {version}"',f'WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\wwatcher-{version}" "UninstallString" \'"$INSTDIR\\uninstall.exe"\'','WriteRegStr HKCU "Software\\wwatcher" "CurrentInstall" "$INSTDIR"','SectionEnd','Section "Uninstall"','SetShellVarContext current']
# Delete only files shipped by this installer. Preserve profiles and unrelated files.
for file in files:lines.append('Delete "$INSTDIR\\'+q(str(file.relative_to(source)).replace(os.sep,'\\'))+'"')
for directory in reversed(directories):
 if str(directory)!='.':lines.append('RMDir "$INSTDIR\\'+q(str(directory).replace(os.sep,'\\'))+'"')
lines += ['ReadRegStr $0 HKCU "Software\\wwatcher" "CurrentInstall"','StrCmp $0 "$INSTDIR" 0 preserve_newer_shortcuts','Delete "$DESKTOP\\wwatcher.lnk"','Delete "$SMPROGRAMS\\wwatcher\\wwatcher.lnk"','RMDir "$SMPROGRAMS\\wwatcher"','DeleteRegValue HKCU "Software\\wwatcher" "CurrentInstall"','preserve_newer_shortcuts:','Delete "$INSTDIR\\uninstall.exe"' ,'RMDir "$INSTDIR"',f'DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\wwatcher-{version}"','SectionEnd']
script=output.with_suffix('.nsi');script.write_text('\n'.join(lines)+'\n',encoding='utf-8')
subprocess.run([a.makensis,'-V2',str(script)],check=True)
print(output)
