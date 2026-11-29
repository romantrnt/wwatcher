#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
qt_prefix="${WWATCHER_QT_PREFIX:-$root/dist/native/qt-toolchain/root/usr}"
build_dir="${WWATCHER_QT_BUILD:-$root/dist/native/qt-build}"
export LD_LIBRARY_PATH="$qt_prefix/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export QT_PLUGIN_PATH="$qt_prefix/lib/qt6/plugins"
export QML_IMPORT_PATH="$qt_prefix/lib/qt6/qml"
export QML2_IMPORT_PATH="$QML_IMPORT_PATH"
export QTWEBENGINEPROCESS_PATH="$qt_prefix/lib/qt6/QtWebEngineProcess"
export QTWEBENGINE_RESOURCES_PATH="$qt_prefix/share/qt6/resources"
export QTWEBENGINE_LOCALES_PATH="$qt_prefix/share/qt6/translations/qtwebengine_locales"
exec "$build_dir/wwatcher-qt" "$@"
