#!/usr/bin/env bash
set -euo pipefail
umask 077
signing_dir="${WWATCHER_ANDROID_SIGNING_DIR:-$HOME/.local/share/wwatcher/android-signing}"
mkdir -p "$signing_dir"
chmod 700 "$signing_dir"
keystore="$signing_dir/release.p12"
password_file="$signing_dir/password"
keytool_bin="${JAVA_HOME:?Set JAVA_HOME to a JDK}/bin/keytool"
if [[ -f "$keystore" ]]; then
  [[ -f "$password_file" ]] || { echo 'Existing keystore has no password file; restore it without replacing the key.' >&2; exit 1; }
  chmod 600 "$keystore" "$password_file"
  "$keytool_bin" -list -keystore "$keystore" -alias wwatcher -storepass:file "$password_file" >/dev/null
  echo "Reusing existing release key: $keystore"
else
  if [[ ! -f "$password_file" ]]; then
    python3 - "$password_file" <<'PY'
import os, secrets, sys
fd = os.open(sys.argv[1], os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, 'w') as f: f.write(secrets.token_urlsafe(48) + '\n')
PY
  fi
  chmod 600 "$password_file"
  "$keytool_bin" -genkeypair -alias wwatcher -keyalg RSA -keysize 3072 -sigalg SHA256withRSA -validity 10000 -dname 'CN=wwatcher local release, O=wwatcher' -storetype PKCS12 -keystore "$keystore" -storepass:file "$password_file" -keypass:file "$password_file"
  chmod 600 "$keystore"
  echo "Created local Android release key: $keystore"
fi
printf 'Keystore and password remain outside the repository. Back up this directory privately for future updates.\n'
