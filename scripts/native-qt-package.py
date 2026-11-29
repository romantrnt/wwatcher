#!/usr/bin/env python3
"""Bundle the coherent Linux Qt runtime; keep the host graphics driver and glibc."""
import os, re, shutil, subprocess
from pathlib import Path
root=Path(__file__).resolve().parent.parent
prefix=Path(os.environ.get('WWATCHER_QT_PREFIX',root/'dist/native/qt-toolchain/root/usr'))
build=Path(os.environ.get('WWATCHER_QT_BUILD',root/'dist/native/qt-build'))
out=Path(os.environ.get('WWATCHER_QT_OUTPUT',root/'dist/native/qt-package'))
app=out/'wwatcher.AppDir'
if app.exists(): shutil.rmtree(app)
(app/'usr/bin').mkdir(parents=True)
lib=app/'usr/lib';lib.mkdir()
shutil.copy2(build/'wwatcher-qt',app/'usr/bin/wwatcher-qt')
for p in (prefix/'lib').glob('libQt6*.so*'):
 if p.name.startswith(('libQt6Quick3D','libQt6SpatialAudio')):continue
 if p.is_symlink():os.symlink(os.readlink(p),lib/p.name)
 elif p.is_file():shutil.copy2(p,lib/p.name)
for name in ['qml']:
 shutil.copytree(prefix/'lib/qt6'/name,lib/'qt6'/name,symlinks=False)
for name in ['platforms','xcbglintegrations','wayland-graphics-integration-client','wayland-shell-integration','platforminputcontexts','platformthemes','imageformats','iconengines','multimedia','tls','networkinformation']:
 source=prefix/'lib/qt6/plugins'/name
 if source.is_dir():shutil.copytree(source,lib/'qt6/plugins'/name,symlinks=False)
shutil.rmtree(lib/'qt6/qml/QtQuick3D',ignore_errors=True)
shutil.copy2(prefix/'lib/qt6/QtWebEngineProcess',lib/'qt6/QtWebEngineProcess')
for name in ['resources','translations']:
 shutil.copytree(prefix/'share/qt6'/name,app/'usr/share/qt6'/name,symlinks=False)
if (prefix/"share/licenses").is_dir():shutil.copytree(prefix/"share/licenses",app/"usr/share/licenses",symlinks=False)
# Dynamic plugin dependencies must be considered in addition to executable DT_NEEDED.
env=dict(os.environ,LD_LIBRARY_PATH=str(prefix/'lib'))
queue=[p for p in app.rglob('*') if p.is_file() and ('.so' in p.name or p.name in ['wwatcher-qt','QtWebEngineProcess'])]
seen=set()
skip=re.compile(r'^(ld-linux|lib(c|m|pthread|dl|rt|resolv|nss_[a-z]+)\.so|lib(GL|EGL|GLX|OpenGL|GLdispatch|gbm|drm)[.-])')
while queue:
 p=queue.pop()
 if p in seen:continue
 seen.add(p)
 r=subprocess.run(['ldd',str(p)],env=env,text=True,capture_output=True)
 if 'not found' in r.stdout:raise RuntimeError(str(p)+'\n'+r.stdout)
 for line in r.stdout.splitlines():
  m=re.search(r'^\s*(\S+) => (/\S+) ',line)
  if not m:continue
  name,source=m.groups()
  if skip.match(name) or (lib/name).exists():continue
  shutil.copy2(source,lib/name,follow_symlinks=True);queue.append(lib/name)
launcher='''#!/bin/sh
set -eu
APPDIR="${APPDIR:-$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)}"
export LD_LIBRARY_PATH="$APPDIR/usr/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export QT_PLUGIN_PATH="$APPDIR/usr/lib/qt6/plugins"
export QML_IMPORT_PATH="$APPDIR/usr/lib/qt6/qml"
export QML2_IMPORT_PATH="$QML_IMPORT_PATH"
export QTWEBENGINEPROCESS_PATH="$APPDIR/usr/lib/qt6/QtWebEngineProcess"
export QTWEBENGINE_RESOURCES_PATH="$APPDIR/usr/share/qt6/resources"
export QTWEBENGINE_LOCALES_PATH="$APPDIR/usr/share/qt6/translations/qtwebengine_locales"
exec "$APPDIR/usr/bin/wwatcher-qt" "$@"
'''
(app/'AppRun').write_text(launcher);(app/'AppRun').chmod(0o755)
shutil.copy2(root/'native/desktop/icons/icon.png',app/'wwatcher.png')
shutil.copy2(root/'native/qt/THIRD-PARTY.md',app/'THIRD-PARTY.md')
shutil.copy2(root/'native/qt/assets/OFL-cjk.txt',app/'OFL-cjk.txt')
(app/'wwatcher.desktop').write_text('[Desktop Entry]\nType=Application\nName=wwatcher\nExec=wwatcher-qt\nIcon=wwatcher\nCategories=AudioVideo;Network;\n')
runtime=Path(os.environ.get('WWATCHER_APPIMAGE_RUNTIME',''))
if not runtime.is_file():raise SystemExit('Set WWATCHER_APPIMAGE_RUNTIME to a trusted x86_64 AppImage runtime; AppDir is ready.')
squash=out/'wwatcher.squashfs'
subprocess.run(['mksquashfs',str(app),str(squash),'-noappend','-comp','gzip','-processors','2'],check=True)
version=re.search(r'WWATCHER_VERSION\[\]="([^"]+)"',(root/'native/qt/version.h').read_text()).group(1).split('-')[0]
image=out/('wwatcher-'+version+'-linux-x86_64.AppImage')
with image.open('wb') as dst:
 for src in [runtime,squash]:
  with src.open('rb') as stream:shutil.copyfileobj(stream,dst)
image.chmod(0o755)
squash.unlink()
subprocess.run(['sha256sum',str(image)],check=True)
print(image)
