#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
node "$root/scripts/native-room-schema.mjs"
node "$root/scripts/native-room-assets.mjs"
case "${1:-}" in
 linux) cd "$root/native/desktop"; npm ci --no-audit --no-fund; npm run build:linux ;;
 windows) cd "$root/native/desktop"; npm ci --no-audit --no-fund; npm run build:win ;;
 android|android-release|android-release-unsigned)
  variant="$1"
  cd "$root/native/android"
  : "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK with platform 35 and build-tools 35.0.0}"
  : "${JAVA_HOME:?Set JAVA_HOME to JDK 17 or 21}"
  version="$(sed -n "s/.*versionName '\([^']*\)'.*/\1/p" app/build.gradle)"
  version="${version%%-*}"
  [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Cannot determine Android version' >&2; exit 1; }
  task=assembleDebug
  source_apk=app/build/outputs/apk/debug/app-debug.apk
  output_apk=wwatcher-${version}-android-debug.apk
  if [[ "$variant" != android ]]; then
    task=assembleRelease
    if [[ "$variant" == android-release ]]; then
      : "${WWATCHER_ANDROID_KEYSTORE:?Set WWATCHER_ANDROID_KEYSTORE to your private release keystore}"
      : "${WWATCHER_ANDROID_PASSWORD_FILE:?Set WWATCHER_ANDROID_PASSWORD_FILE to an owner-readable password file}"
      python3 - "$WWATCHER_ANDROID_KEYSTORE" "$WWATCHER_ANDROID_PASSWORD_FILE" "${WWATCHER_ANDROID_KEY_PASSWORD_FILE:-$WWATCHER_ANDROID_PASSWORD_FILE}" <<'PY'
import os, stat, sys
for name in sys.argv[1:]:
 s = os.stat(name)
 if not stat.S_ISREG(s.st_mode) or s.st_uid != os.getuid() or s.st_mode & 0o077:
  raise SystemExit('Signing files must be owned by the current user and have permissions 600: ' + name)
PY
      source_apk=app/build/outputs/apk/release/app-release.apk
      output_apk=wwatcher-${version}-android-release.apk
    else
      unset WWATCHER_ANDROID_KEYSTORE WWATCHER_ANDROID_PASSWORD_FILE WWATCHER_ANDROID_KEY_PASSWORD_FILE
      source_apk=app/build/outputs/apk/release/app-release-unsigned.apk
      output_apk=wwatcher-${version}-android-release-unsigned.apk
    fi
  fi
  if [[ -x ./gradlew ]]; then ./gradlew --no-daemon "$task"; else gradle --no-daemon "$task"; fi
  mkdir -p "$root/dist/native"
  cp "$source_apk" "$root/dist/native/$output_apk"
  ;;
 *) echo 'usage: scripts/native-build.sh linux|windows|android|android-release|android-release-unsigned' >&2; exit 2 ;;
esac
node "$root/scripts/native-checksums.cjs"
