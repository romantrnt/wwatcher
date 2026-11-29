#!/usr/bin/env bash
# Trust one QA CA only inside the disposable emulator's process mount namespace.
set -euo pipefail
serial=emulator-5582
cert="${1:?Usage: native-android-qa-ca.sh /path/to/disposable-ca.pem}"
name="$(adb -s "$serial" emu avd name | head -n1 | tr -d '\r')"
[[ "$name" == wwatcher-disposable-tls ]] || { echo 'Refusing a non-disposable AVD' >&2; exit 1; }
openssl x509 -in "$cert" -noout -subject | rg -q 'wwatcher disposable emulator QA CA' || { echo 'Unexpected QA CA identity' >&2; exit 1; }
openssl x509 -in "$cert" -noout -ext basicConstraints | rg -q 'CA:TRUE' || exit 1
hash="$(openssl x509 -in "$cert" -noout -subject_hash_old)"
[[ "$hash" =~ ^[a-f0-9]{8}$ ]] || exit 1
if ! adb -s "$serial" root; then timeout 30 adb -s "$serial" wait-for-device; fi
timeout 30 adb -s "$serial" wait-for-device
[[ "$(adb -s "$serial" shell id -u | tr -d '\r')" == 0 ]] || { echo 'Disposable AVD root unavailable' >&2; exit 1; }
adb -s "$serial" push "$cert" /data/local/tmp/wwatcher-qa-ca.pem >/dev/null
adb -s "$serial" shell "mkdir -p /data/local/tmp/wwatcher-qa-cacerts && cp /apex/com.android.conscrypt/cacerts/* /data/local/tmp/wwatcher-qa-cacerts/ && cp /data/local/tmp/wwatcher-qa-ca.pem /data/local/tmp/wwatcher-qa-cacerts/$hash.0 && chmod 755 /data/local/tmp/wwatcher-qa-cacerts && chmod 644 /data/local/tmp/wwatcher-qa-cacerts/* && chcon -R u:object_r:system_file:s0 /data/local/tmp/wwatcher-qa-cacerts"
adb -s "$serial" shell 'for pid in $(pidof zygote64 zygote); do nsenter --mount=/proc/$pid/ns/mnt -- mount --bind /data/local/tmp/wwatcher-qa-cacerts /apex/com.android.conscrypt/cacerts || exit 1; done'
echo 'QA CA trusted by new apps in disposable AVD only; binding disappears on emulator reboot.'
