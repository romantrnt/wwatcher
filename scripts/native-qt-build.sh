#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
qt_prefix="${WWATCHER_QT_PREFIX:-$root/dist/native/qt-toolchain/root/usr}"
build_dir="${WWATCHER_QT_BUILD:-$root/dist/native/qt-build}"
cmake_bin=cmake
if [[ -x "$qt_prefix/bin/cmake" ]]; then cmake_bin="$qt_prefix/bin/cmake"; fi
export LD_LIBRARY_PATH="$qt_prefix/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
"$cmake_bin" -S "$root/native/qt" -B "$build_dir" -G Ninja -DCMAKE_BUILD_TYPE=RelWithDebInfo -DCMAKE_PREFIX_PATH="$qt_prefix"
"$cmake_bin" --build "$build_dir" --parallel "${WWATCHER_BUILD_JOBS:-2}"
