# Disposable Android HTTPS acceptance

This is local QA, not an internet deployment or physical-device result. Production WebView TLS, hostname checks and mixed-content policy remain unchanged. Never import the QA CA into a host, phone, ordinary AVD or production trust store.

The dedicated `wwatcher-disposable-tls` AVD on `emulator-5582` is a disposable copy of the native acceptance AVD. Its CA binding is applied only to the zygote mount namespace and disappears on reboot. The helper refuses a different AVD identity. The original AVD on port 5580 is preserved.

Use a short-lived QA CA named `wwatcher disposable emulator QA CA` and a server certificate covering `10.0.2.2`, `127.0.0.1` and `localhost`. Keep private keys mode 600 under ignored `dist/native/`; do not commit them. The bridge listens only on host loopback 19840 and forwards unchanged HTTP/WebSocket streams to an independent loopback backend on 19839. The emulator accesses host loopback at `https://10.0.2.2:19840/`.

Run `scripts/native-android-qa-ca.sh /absolute/path/to/ca.pem` only after booting that disposable AOSP userdebug AVD. Force-stop/relaunch the tested app so it inherits the test trust namespace. Do not change the APK, enable a production SSL bypass, or disable hostname validation. Verify the ordinary release APK, identity and certificate separately.

Record exact backend/frontend SHA, APK SHA256, emulator API, scenario results and screenshots. Distinguish native toolbar/BottomSheet and system Back from HTML controls rendered inside WebView. Test invite entry, video/source/queue/chat/voice, settings and RU/EN/中文 persistence, Back and reconnect. A trusted local CA does not prove external networks, VPN, public TLS, TURN allocation or physical Android.

Stop the disposable emulator before running heavyweight desktop acceptance. An AVD restart removes the bind mount; repeat explicit QA trust setup only in this disposable AVD when needed.

The separate native room candidate may use loopback backend 19846 and HTTPS 19847 (`https://10.0.2.2:19847/`). This keeps the manual 19840 instance intact. Do not install or automate on Roman's open emulator until he explicitly hands it over. The test-only `ui-cdp` mode accepts `-e qaOrigin https://10.0.2.2:19847/` for this instance; its allowlist contains only the two documented emulator QA origins. It still requires an SDK emulator and ordinary valid TLS. The release APK contains none of this inspection code.
