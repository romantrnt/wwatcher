# wwatcher native clients

Clients share the hosted room server, protocol and media controller. The current source is integrating separate room interfaces: Qt Quick/QML on Linux/Windows, and Material Views on Android. The remote engine supplies the video stage and existing controller; it is not the main app interface. The published `v0.2.0-rc.1` still has the earlier interface. Source integration and screenshots below do not announce a newer release.

On a fresh install, clients use **https://170.168.16.240/**. A saved custom server or room address takes precedence. No hidden local room server is started. All participants must use the same working HTTPS server for cross-device rooms. A server must also provide the matching native presentation adapter before these new clients can be accepted for release.

## Desktop: native Qt candidate

The active desktop implementation is `native/qt`: Qt Quick Controls with a native title bar, navigation, chat and transport. On Linux, Qt WebEngine supplies only the media stage/controller. Windows uses Microsoft Edge WebView2 for this stage because the official Windows Qt WebEngine runtime lacks H.264. It exposes no QWebChannel or native QObject to remote pages. Electron 0.2.8 is an intermediate reference and is not the final desktop release.

Use one coherent Qt 6.8+ SDK with Quick Controls, Multimedia and WebEngineQuick, plus its **WebP image plugin and FFmpeg multimedia plugin**. Missing runtime plugins leave the fish background absent even when compilation succeeds. CMake 3.25+, Ninja and a C++20 compiler are required.

```sh
WWATCHER_QT_PREFIX=/path/to/qt scripts/native-qt-build.sh
WWATCHER_QT_PREFIX=/path/to/qt scripts/native-qt-run.sh
```

The current local candidate uses source `ef437b2078e79fead578eab02442a90ad6f492a9` (0.3.0-rc.1). Linux acceptance confirmed ordinary room entry, native playback/queue/chat, preserved state through settings, English before the first visible frame and through connection errors, System/Light/Dark themes, fish recovery and persistent animation-off. The microphone permission bug was an incorrectly unscoped Qt permission enum. The corrected native Allow action captured the laptop's real input; an independent browser peer received increasing RTP packets and audio energy. This was a same-laptop test, not external-network acceptance.

Ready local files (not a published release):

| Platform | File | SHA256 |
| --- | --- | --- |
| Linux | `dist/native/qt-native-current/wwatcher-0.3.0-linux-x86_64.AppImage` | `e33112c2fee9c291ca278ba36c7d18e0718d2d69678c4f450f6958944b4af657` |
| Windows | `dist/native/qt-native-current/windows/wwatcher-0.3.0-win-x64.exe` | `17bc8fde9abf509e3aad2973f897ca3f3eb910481fde2ff4f588c0b76484eaa0` |
| Android | `dist/native/qt-release-candidate/wwatcher-0.3.0-android-release.apk` | `87a69071ef9916a3e4ba3f3e4db24a1a2c66141bb2b920506cb9762da86433d7` |

For the matching local server: `./dist/native/qt-native-current/wwatcher-0.3.0-linux-x86_64.AppImage --server http://127.0.0.1:19846/`. Other Linux distributions remain unverified. Windows [CI run 46268237412](https://github.com/romantrnt/wwatcher/actions/runs/46268237412) installed the per-user EXE, retained the profile, decoded H.264 and checked Leave/Escape with the same player and restored focus. The EXE has no Authenticode publisher certificate. Physical Windows microphone acceptance remains open. Android signed code16 upgraded code15 in place and retained English/light preferences; native peer gain 43%, mute/unmute and master 50% produced actual audio volume 0.215. Its package ID and production signer remain unchanged.

`scripts/native-qt-package.py` bundles the coherent Linux SDK with a trusted `WWATCHER_APPIMAGE_RUNTIME`. Windows uses `scripts/native-qt-windows.ps1 -QtPrefix ...` with MSVC 2022 and the manual **Native Qt Windows candidate** workflow; its artifacts do not publish a release.

### Historical Electron build

Electron 45.5.0 and electron-builder 26.18.0, pinned in `native/desktop/package-lock.json`. Build with Node 22+:

```sh
scripts/native-build.sh linux
scripts/native-build.sh windows
```

Outputs: `dist/native/wwatcher-0.2.0-linux-x86_64.AppImage` and `dist/native/wwatcher-0.2.0-win-x64.exe`. The EXE is **portable**, not an installer, and unsigned; no publisher certificate is bundled. Windows builds normally run on Windows in CI; cross-building on Linux may require Wine and additional electron-builder downloads.

For Linux, make the AppImage executable and launch it. If FUSE is unavailable, run it with `--appimage-extract-and-run`. The Chromium sandbox remains enabled. Open native settings with **Ctrl+Shift+S** or the application menu. The web app’s “сборки и обновления” link also opens this panel. Choose “открыть wwatcher” to return to the official server, or enter a custom server or room link. On a connection failure, native settings show retry and server options without requiring a working connection. An optional `WWATCHER_URL` environment variable selects the initial address. Desktop also accepts loopback HTTP (`localhost`, `127.0.0.1`, `[::1]`) for local development; public URLs require HTTPS.

Remote pages have Node disabled, context isolation and renderer sandboxing enabled, and no preload/native bridge. External navigation asks before opening the system browser. Only the configured origin may request microphone access, with explicit confirmation; provider frames cannot request arbitrary device access.

In the new source, `room.html` is a local application workspace, backed by a separate sandboxed `WebContentsView`. Its minimal preload exposes only fixed room capabilities; main checks the exact local main frame, validates data against the shared schema and bounds the stage to the window. Remote engine/provider pages receive no privileged preload. The queue, source form, chat, mixer and transport belong to the local workspace. Fish animation is local; attaching the engine unloads its redundant web background decoder.

## Android

Java/Material client with a WebView media/controller engine, Android 8+ (API 26), compile/target SDK 35. The new source uses `RoomScreen`/`RoomViews` for actual native screens and sheets. MainActivity owns the WebView, origin/TLS guards, permissions, lifecycle and serialized data transport; it exposes no `addJavascriptInterface`. Native Back handles sheets, fullscreen, pages and leaving the room before returning to the launcher. App settings remain available independently of the server. Local Android 35 emulator code14 acceptance confirmed native Rooms/Create, four room tabs, decoded direct MP4 playback, seek, the same engine in Chat mini-player, native message sending and IME, and readable source entry in light and dark themes. The missing normal `MODIFY_AUDIO_SETTINGS` permission caused the earlier WebRTC `NotReadableError`. Signed code15 fixed it: an ordinary Mic/Allow action produced increasing inbound and outbound RTP on both Android 35 emulator and an independent browser peer. The peer used a synthetic microphone; physical phones, external networks and full provider acceptance remain unverified. The signed 0.2.8/code15 APK is a local candidate, not a published release.

Build with JDK 17 or 21, Gradle 8.11.1, SDK platform 35 and build-tools 35.0.0:

```sh
export JAVA_HOME=/path/to/jdk
export ANDROID_HOME=/path/to/android-sdk
export PATH="/path/to/gradle-8.11.1/bin:$JAVA_HOME/bin:$PATH"
scripts/native-build.sh android
```

Output: `dist/native/wwatcher-0.2.0-android-debug.apk`, package `io.github.romantrnt.wwatcher`. This is a **debug-signed test APK**. The developer key is generated by Android tooling and is not committed; rebuilding on another machine can change its signing identity. A public release needs a stable private signing key and device testing.

Install development APKs only on a separate test device/profile. Do not replace the published signed app with a debug APK or reuse a lower version code for an update. Microphone use requires both the in-app confirmation and Android permission, and is restricted to the configured origin. No camera permission is requested. File/content access and mixed HTTP content are disabled. Third-party cookies are disabled; third-party login and provider playback depend on actual WebView behavior and are not claimed universally supported.

The canonical fish films/posters remain in `public/art`. Both the native asset script and Android's `preBuild` tasks prepare them for packaging; large Android copies are generated and ignored by Git. Direct Gradle builds also copy the canonical bridge schema, so Android Studio does not silently produce an app without its assets.

## Signed Android release

The production variant disables debugging and never falls back to the debug key. Keep the release key for future updates. The local key generator creates an RSA 3072-bit PKCS12 key and a random password file outside Git, with directory permissions 700 and file permissions 600. Running it again reuses the same key:

```sh
scripts/native-keygen.sh
export WWATCHER_ANDROID_KEYSTORE="$HOME/.local/share/wwatcher/android-signing/release.p12"
export WWATCHER_ANDROID_PASSWORD_FILE="$HOME/.local/share/wwatcher/android-signing/password"
scripts/native-build.sh android-release
```

`JAVA_HOME`, `ANDROID_HOME` and Gradle must be set as above. Only file paths go through the environment; Gradle reads passwords from protected files, and no password is passed on the command line. `WWATCHER_ANDROID_KEY_ALIAS` defaults to `wwatcher`. An existing key with a different key password may use `WWATCHER_ANDROID_KEY_PASSWORD_FILE`. The build entry point rejects signing files owned by another user or readable by group/others. Missing signing inputs stop the signed build.

Output: `dist/native/wwatcher-0.2.0-android-release.apk`. This is a release-signed APK, with debugging disabled, using the owner's local release identity. It is not a Play Store submission or a claim of device validation. Privately back up the signing directory; its key is needed to ship updates under the same identity. A debug APK uses a different identity and cannot be upgraded in place to this release APK.

For a build machine without access to the key:

```sh
scripts/native-build.sh android-release-unsigned
```

This produces `wwatcher-0.2.0-android-release-unsigned.apk`, which is **not installable until signed**. Sign it locally with SDK build-tools, using password-file paths:

```sh
apksigner sign --ks "$WWATCHER_ANDROID_KEYSTORE" --ks-key-alias "${WWATCHER_ANDROID_KEY_ALIAS:-wwatcher}" \
  --ks-pass "file:$WWATCHER_ANDROID_PASSWORD_FILE" \
  --key-pass "file:${WWATCHER_ANDROID_KEY_PASSWORD_FILE:-$WWATCHER_ANDROID_PASSWORD_FILE}" \
  --out dist/native/wwatcher-0.2.0-android-release.apk \
  dist/native/wwatcher-0.2.0-android-release-unsigned.apk
apksigner verify --verbose --print-certs dist/native/wwatcher-0.2.0-android-release.apk
node scripts/native-checksums.cjs
```

## Signed native updates

The Qt candidate and Android clients check release **metadata only** about 15 seconds after launch, at most once per installed version per 12 hours under normal clock conditions. Android debug builds and APKs with no embedded update key skip that startup check. A verified result is shown quietly in native settings; it does not open an installer, interrupt video, or replace a settings form. A saved badge after a restart is a notice, not authorization to install from stale data. “проверить” checks on demand independently of the cooldown. No installer binary downloads or installation happen until requested.

The client queries the official GitHub Releases list and verifies the exact release's signed `update-manifest.txt` against a release public key embedded in the app. A chosen custom room server cannot change update URLs or the pinned key.

Release metadata only selects a candidate. A newer version and increasing build code, the current release channel, an authenticated replay floor, exact fixed official asset links, bounded HTTPS redirects, signed byte count and SHA256 must all pass. Builds made without the dedicated update public key fail closed and offer the manual release list. The GitHub account and TLS do not replace the manifest signature. Stable builds do not offer prereleases. No security bypass or silent updater is implemented.

- **Linux:** presses “скачать обновление”, checks the actual file, then asks before atomic replacement of the current AppImage. It preserves an independent backup and requires a manual restart. A symlink, hardlink, read-only location or non-user-controlled directory is not updated; choose manual installation in that case.
- **Windows Qt:** verifies the installer EXE, then asks before launching it. The per-user installer stores each version separately and preserves the app profile. It bundles the official Microsoft WebView2 bootstrapper; the app itself has no Authenticode publisher certificate. The older Electron portable updater is historical.
- **Android:** verifies the APK, the unchanged application ID, the existing release certificate, non-debuggable variant, exact signed version and increasing version code. Then Android asks for per-app sideload permission if needed and shows its own installer confirmation. There is no uninstall/data clear. A debug-signed install does not update to the release APK. Canceling or failing verification leaves the old APK installed.

Clients that predate this updater must install the first updater-aware release manually once. Update-key rotation and APK-key rotation are separate reviewed trust migrations, not a remote setting.

### Create update metadata for a reviewed release

Use a dedicated owner-protected RSA (3072-bit or stronger) manifest key, separate from the existing APK signer. Embed **only** its public key before producing the artifacts, review the public-key diff, and commit the public pin (never the private key). The helper refuses an existing-key change:

```sh
node scripts/native-update-manifest.cjs pin /path/to/update-public.pem
```

On each new release, update both desktop/Android `BUILD_TAG`, desktop `CURRENT_CODE` and Android Gradle `versionCode`. Keep the numeric artifact version, Gradle `versionName`, desktop package version and filenames in sync. Build all three clients, sign the production APK with the existing APK key as documented above, and test their upgrade path. Then create and verify the manifest with `JAVA_HOME`, `PATH` and `ANDROID_HOME` set:

```sh
node scripts/native-update-manifest.cjs sign v0.2.1-rc.1 3 dist/native /owner/private/wwatcher-update.pem
node scripts/native-update-manifest.cjs verify dist/native
```

Check that `apksigner` and `aapt` confirm the production APK cert, package, version and non-debuggable status. The command uses the protected private key by file path, refuses overwrite, and verifies the pinned signature and exact hashes. Upload `update-manifest.txt`, the signed APK, Linux AppImage and Windows EXE under the matching GitHub release tag together before promotion. Keep missed or unsupported builds manual rather than advertising a manifest with substitute bytes.

The manifest is one standard Base64 RSA/SHA256 PKCS#1 v1.5 signature line followed by the exact LF-terminated ASCII lines `wwatcher-update-v1`, `tag`, `code`, `linux_size`, `linux_sha256`, `windows_size`, `windows_sha256`, `android_size`, `android_sha256`, in that order. No BOM, duplicate or extra fields. Clients cap manifest at 16 KiB and assets at 512 MiB. Only GitHub and named GitHub release-CDN domains may serve update content. Signed metadata can still be withheld; there is no revocation service or silent key rotation.

## Checks and CI

`native-smoke.cjs` and `native-locale-smoke.mjs` below are baseline utilities for the earlier hosted-room packages. Their room selectors are not acceptance of the new local workspace/Material room UI. The new bridge contract is [ROOM-CLIENT-V1.md](native/ROOM-CLIENT-V1.md); source-only desktop execution and actual composited captures are recorded in [desktop-room-working-2026-11-29.json](native/acceptance/desktop-room-working-2026-11-29.json). New package, Android room, fast mixer and cross-platform acceptance remain separate requirements.

```sh
npm test --prefix native/desktop
node scripts/native-update-android-smoke.cjs # needs JAVA_HOME and ANDROID_HOME
node --check native/desktop/main.cjs
node scripts/native-checksums.cjs
(cd dist/native && sha256sum -c SHA256SUMS)
```

The build entry point writes `SHA256SUMS` and `artifacts.json` for the available packages. The manual `.github/workflows/native-build.yml` builds separate Linux, Windows and Android artifacts with checksums. Android CI emits a debug APK and an unsigned release APK; private release keys and passwords are never uploaded. It does not deploy a backend or publish releases.

For an artifact-level Linux check on a Linux desktop:

```sh
node scripts/native-smoke.cjs "$PWD/dist/native/wwatcher-0.2.0-linux-x86_64.AppImage"
```

This launches the actual AppImage with a disposable profile, deliberately unreachable initial URL to enter fallback settings, and a loopback fixture. Set `WWATCHER_SMOKE_URL=http://127.0.0.1:8787/` to check an already running development backend instead. It checks setup, URL validation, room navigation, saved configuration, remote Node isolation. Evidence goes to `dist/native/verification/`. It does not prove real provider playback, microphone behavior or native keyboard shortcuts. See `native/BUILD-RESULTS.md` for the observed build/runtime results and limits.

## Real-package upgrade acceptance

Use a separate native worktree and a dedicated disposable emulator, keeping the published baseline and an independently built newer candidate in separate directories. Do not change production version constants or trust pins merely to run the test. The candidate must retain the existing Android release signer and increase both version and code.

```sh
node scripts/native-update-acceptance.cjs /path/to/published /path/to/candidate v0.2.1-rc.1 3 /path/to/new-evidence-directory
WWATCHER_SMOKE_TAG=v0.2.1-rc.1 node scripts/native-smoke.cjs /path/to/new-evidence-directory/installed/wwatcher.AppImage
```

The acceptance helper authenticates the published manifest with the real public pin, verifies both release APK identities, then uses an ephemeral in-memory manifest key and fixture HTTPS transport to exercise actual package staging. It checks unsigned/tampered metadata, rollback floor, corrupted bytes and cleanup on all platforms. Linux atomic replacement retains an independent baseline backup and a profile marker. `WWATCHER_SMOKE_TAG` asserts the version visible in the actual launched native settings. Nothing is uploaded or signed with the production manifest private key.

The Android instrumentation runner is built only in `androidTest`, never in the production APK. For the documented code2→code3 fixture, copy the separately built signed 0.2.1 APK and unsigned variant to `native/android/app/src/androidTest/assets/valid.apk` and `unsigned.apk` (both ignored by Git). With the existing protected release signing paths set, build:

```sh
gradle -p native/android --no-daemon assembleReleaseAndroidTest
export ANDROID_SERIAL=emulator-5580 # your own dedicated Android 35 AVD
adb install /path/to/published/wwatcher-0.2.0-android-release.apk
adb install -t native/android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk
adb shell am instrument -w io.github.romantrnt.wwatcher.test/io.github.romantrnt.wwatcher.UpdateAcceptance
adb shell am instrument -w -e mode install io.github.romantrnt.wwatcher.test/io.github.romantrnt.wwatcher.UpdateAcceptance
```

The runner invokes the installed production `Updates.download` using local transport fixtures and the real Android PackageManager. It rejects a hash-correct unsigned APK, rejects corrupted bytes, checks cleanup, and invokes the normal `MainActivity.installPending` after verification. The install mode deliberately remains active while Android displays its per-app sideload permission and installer confirmation; cancel/allow those system screens explicitly. Confirm the installed version afterward and check that existing preferences remain. Repeat the baseline sequence on a fresh test AVD rather than downgrading an existing installation. Emulator results do not establish physical-device compatibility, and Wine results do not establish native Windows behavior. See `native/UPDATE-ACCEPTANCE.md` for the observed run and pending integration boundaries.

### Native language and packaged UI acceptance

Native settings and the room support RU, EN and 中文. Desktop persists its UI choice in owner-readable `ui-language.json`; Android uses private application preferences. Opening native settings reads the language only from the configured room origin. An explicit native choice is retained until the remote renderer is ready, then delivered through the existing settings event. A room language is not overwritten at startup when no native change is pending. No `addJavascriptInterface`, Node access or remote privileged locale interface is exposed.

Run the actual packaged entry point with disposable profiles:

```sh
WWATCHER_CANDIDATE_SHA=<exact-source-sha> node scripts/native-locale-smoke.mjs /absolute/path/wwatcher.AppImage /absolute/path/new-evidence
WWATCHER_SMOKE_WINE=1 WINEPREFIX=/absolute/path/isolated-wine-prefix WWATCHER_CANDIDATE_SHA=<exact-source-sha> node scripts/native-locale-smoke.mjs /absolute/path/wwatcher.exe /absolute/path/new-wine-evidence
```

This checks actual native language controls, each language after a normal window close and new process, and the first setup-to-room language handoff. `WWATCHER_NATIVE_ROOM_CAPTURE=1` also captures the light empty room after fonts and ambient media are ready. Evidence includes the artifact SHA256. A SIGTERM immediately after a preference change is a crash test, not the ordinary close/restart acceptance path. Wine remains Wine, not physical Windows.

The Linux package uses `desktopName: wwatcher.desktop` and `linux.syncDesktopName` so the desktop entry and running window identity agree. Approved launcher assets are packaged independently of the README composite and web favicon.

For an Android-only local HTTPS fixture, see [disposable QA instructions](native/candidate/ANDROID-QA.md). Test-only WebView inspection is in `src/androidTest`; it is excluded from the release APK. Stop inspection and remove the adb forward when finished. Do not enable release WebView debugging or bypass TLS for acceptance.

When preparing an actual release, update the desktop package version and `releases.cjs` build tag together with Android `versionName`, increasing `versionCode` and `Releases.java` build tag. Keep the existing application IDs and signer. Local `dist/native/final-candidate` version/code overrides are test fixtures and must not be published as a release by accident.

For legacy clients that only had a session credential, deploy and load the identity-aware frontend while the old room document is still alive before closing/updating the app. A normal reload retains that session credential so the identity module can remember it after the authenticated welcome. A new package cannot recover a credential already lost by an old process. Preserving an application profile marker alone does not prove preservation of the host role.

When local Git archives exist under ignored `dist/`, run source tests explicitly to avoid recursively counting duplicate archived copies:

```sh
node --test tests/*.test.mjs native/desktop/*.test.cjs
```

## Latest local QA checkpoint

[Candidate0.2.7 package acceptance](native/acceptance/room-packages-027-2026-11-29.md) records actual AppImage and Wine checks, stable Android release signing, update corruption rejection and exact hashes. The new Android room UI still requires runtime acceptance; these local packages have not been published.
