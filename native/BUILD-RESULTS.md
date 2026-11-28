# wwatcher native build results

2026-11-28, Arch Linux x86_64.

- Desktop URL/origin tests: 2 passed. Main-process and native script syntax checks passed.
- Linux AppImage: built and copied into `dist/native/`. SHA256 verification passed. Launched through the actual AppImage entry point with Chromium sandbox enabled, using `--appimage-extract-and-run`.
- Linux runtime smoke: setup rendered; public HTTP rejected; room URL entered through the form; saved configuration verified in a disposable profile; remote pages had no Node globals. Both the loopback fixture and the existing backend at `http://127.0.0.1:8787/` loaded successfully. Screenshots and JSON evidence are in `dist/native/verification/`.
- Native keyboard shortcut: not verified. CDP and X11 test input did not reach the Electron handler; this is not counted as a passing runtime check.
- Toolchain: isolated OpenJDK 21.0.2 and Gradle 8.11.1 downloaded and checked against official SHA256 files. Gradle project configuration succeeded. Android SDK installation is in progress.
- Android APK: build pending SDK installation. `adb devices` found no connected devices, so physical installation/playback/microphone verification is unavailable.
- Windows portable EXE: packaging pending completion of a resumed Electron runtime download. No native Windows machine is attached.

No public backend URL is embedded or invented. All platforms require the same reachable HTTPS backend for cross-device rooms. The local development smoke does not establish public HTTPS reachability, provider playback, voice, reconnect or physical-device compatibility.
