# wwatcher native build results

2026-11-28, Arch Linux x86_64.

- Desktop URL/origin tests: 2 passed. Main-process and native script syntax checks passed.
- Linux AppImage: built and copied into `dist/native/`. SHA256 verification passed. Launched through the actual AppImage entry point with Chromium sandbox enabled, using `--appimage-extract-and-run`.
- Linux runtime smoke: setup rendered; public HTTP rejected; room URL entered through the form; saved configuration verified in a disposable profile; remote pages had no Node globals. Both the loopback fixture and the existing backend at `http://127.0.0.1:8787/` loaded successfully. Screenshots and JSON evidence are in `dist/native/verification/`.
- Native keyboard shortcut: not verified. CDP and X11 test input did not reach the Electron handler; this is not counted as a passing runtime check.
- Android: SDK Platform 35 and build-tools 35.0.0; Gradle 8.11.1 on OpenJDK 21.0.2. Debug and locally signed release APK built. Verified release signature and that debuggable is absent. The normal release lint run was blocked by fetching two Google Maven JARs; package/signature verification ran separately. No physical Android device was attached.
- Windows: portable x64 EXE built and checksum verified. The Wine run opened setup but renderer smoke timed out; native Windows playback and signing are unverified.
- Checksums and package metadata: `dist/native/SHA256SUMS` and `dist/native/artifacts.json`. Use the release APK for new sideload installations; the debug APK is a separate debug signer and not an upgrade path.

No public backend URL is embedded or invented. All platforms require the same reachable HTTPS backend for cross-device rooms. The local development smoke does not establish public HTTPS reachability, provider playback, voice, reconnect or physical-device compatibility.
