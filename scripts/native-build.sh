#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
case "${1:-}" in
 linux) cd "$root/native/desktop"; npm ci --no-audit --no-fund; npm run build:linux ;;
 windows) cd "$root/native/desktop"; npm ci --no-audit --no-fund; npm run build:win ;;
 android)
  cd "$root/native/android"
  : "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK with platform 35 and build-tools 35.0.0}"
  : "${JAVA_HOME:?Set JAVA_HOME to JDK 17 or 21}"
  if [[ -x ./gradlew ]]; then ./gradlew --no-daemon assembleDebug; else gradle --no-daemon assembleDebug; fi
  mkdir -p "$root/dist/native"
  cp app/build/outputs/apk/debug/app-debug.apk "$root/dist/native/Smotrelka-0.1.0-android-debug.apk"
  ;;
 *) echo 'usage: scripts/native-build.sh linux|windows|android' >&2; exit 2 ;;
esac
