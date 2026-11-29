# Native acceptance checkpoint

2026-11-29. Worktree: `/home/khugardin/Documents/wwatcher-native`.
Base: `4d14a110f0b2b8d8ce413e0cff4147a60e0b3dad` (detached).
The original main checkout is at `ec30a4f771166f46f9aed94030d88d13777132aa` and was clean on inspection.

Published baseline: `v0.2.0-rc.1`, source `ff6f65bc14787d8f885df76b4322e4b9e4dca2a3`, published 2026-11-28T23:06:37Z. The native source in the base contains that implementation. The preserved release files passed pinned manifest signature, all three SHA256 hashes and production APK verification.

| Published file | SHA256 |
| --- | --- |
| `wwatcher-0.2.0-android-release.apk` | `ec858857c0f0d35610e317e7a083b165bc54c018cb1efae9bce06df386463b67` |
| `wwatcher-0.2.0-linux-x86_64.AppImage` | `b8ed29d5ac6fea901e5136080e7f1008cca575fdd2c03ba6cee1a865e12634a6` |
| `wwatcher-0.2.0-win-x64.exe` | `e27abf43c54f2e3a9b4f7de03b0904cb01b8ec3c18a072d44504bdc6f39daab0` |

Android identity: `io.github.romantrnt.wwatcher`; existing production certificate SHA256 `322c7c3fe73c6cdb7477c10e7e8b6245be24350a5e6a45f138619fa1bdeecf71`. Existing keystore and password remain outside Git with owner-only 600 permissions. No key generation or rotation was performed.

Completed so far: 11 desktop policy/release/update tests; Android verifier and discovery JVM tests; actual published AppImage first launch, settings, HTTP rejection, fixture navigation, saved server and remote Node isolation. Evidence: `dist/native/verification/published-linux/`.

A separate local 0.2.1 candidate is being built under `dist/native/upgrade-candidate/` solely for upgrade acceptance. It is not a published release or a version bump of the source checkout. Physical Android: `adb devices` was empty. Physical Windows: unavailable. Further acceptance results will be appended before handoff.

Designer coordination was sent to task `6b0b6a45-21b0-83ea-a5d8-8ea3519340f1`: this work owns packaging/update verification; existing screen files and designer styling remain in that task's scope. No release or deployment is authorized by this parallel task.

## Resumed acceptance

Separate candidate `v0.2.1-rc.1`, code 3, has been built locally with the original APK key. Candidate APK SHA256: `dfc550dfe53b9091aa7fef767eace72fd62e27d0af0324cd8e4986aa2455940f`; AppImage: `bbaf4fcdf86733aaf938a9b17fb28386d59b0cf42d4a2a57df72aa9fac4785ec`; EXE: `9c9af0def014772bf0fce0ea1263db4a992cc9d3bc19e69eea012bb3fe18fd61`. The Windows acceptance build uses `compression=store` to bound resource use; production packaging settings are unchanged. These candidates are not published releases.

`scripts/native-update-acceptance.cjs` passed with actual packages: unsigned/tampered metadata and replay are rejected; damaged bytes on each platform are rejected and removed; real AppImage atomic replacement retains an independent original backup and an adjacent profile marker. Manifest transport uses fixture responses and an ephemeral in-memory test key; production pins and the manifest private key are untouched. The replaced AppImage then passed the real entry-point smoke with expected tag `v0.2.1-rc.1`.

Android 35 KVM emulator: the actual published release APK installed successfully. The instrumentation runner invokes the installed production `Updates.download` with local transport fixtures and the real Android PackageManager. It accepted the separately built release, rejected a hash-correct unsigned APK at identity/signature validation, rejected corrupted bytes, and verified failed staging cleanup. System installer interaction is in progress; do not count it as passed yet. Physical Android and physical Windows remain unavailable.

Original package-icon selection received: `87EB28E3-F27C-4959-A7FF-0215BDD0C30D.jpg` (Library `libfile_fde3_f-c6c73c9aea9481918988ca42698ea204_d3b254e88cd0819185a0024bd7f7605f`). Designer task was asked for final PNG/ICO/Android launcher resources. This task has not altered graphics or substituted the corner wordmark as a package icon.

## Completed Android and runtime checks

- On the dedicated Android 35 KVM AVD (`emulator-5580`), declining sideload permission retained versionCode 2 / versionName 0.2.0. Allowing it opened the actual Android system installer, which asked to update wwatcher. Confirming **UPDATE** installed code 3 / 0.2.1 without uninstall or data clearing.
- The APK pulled from the installed package exactly matched candidate SHA256 `dfc550dfe53b9091aa7fef767eace72fd62e27d0af0324cd8e4986aa2455940f`. Android reported no DEBUGGABLE package flag. The existing SharedPreferences marker survived.
- After relaunch the actual Android settings displayed installed `0.2.1-rc.1`; the official HTTPS entry loaded the existing source-selection screen. Host HTTPS acceptance returned HTTP 200 with certificate verification enabled. Screenshots/XML and install logs are under `dist/native/verification/android-emulator/`.
- The published Windows 0.2.0 EXE started in isolated Wine 11.19. Its renderer answered with readyState `complete`, title `wwatcher`, and no Node `require` global at the official HTTPS entry. This is Wine evidence, not a physical Windows test.
- All 11 desktop tests pass again after acceptance changes. No web design, playback, voice, sync, IPC contract, Android signer or production manifest pin was changed.

Final package-icon resources and the distinct Android/desktop UI entrypoint contract are awaiting the designer. The functional candidate must not be promoted as the final combined design build. No release or deployment was performed by this task.

The newly staged Windows EXE also started successfully in the same isolated Wine prefix. Its renderer returned `readyState=complete`, title `wwatcher`, and no Node global; a screenshot was captured. The server configuration hash was unchanged, and the shared profile's startup discovery record changed to `build: v0.2.1-rc.1`. Evidence: `windows-upgrade-wine.json` and `windows-upgraded.png`. The old published EXE remains intact. This validates staged launch/profile continuity under Wine, not native Windows or Authenticode.

The owned Android AVD was shut down cleanly after the screenshots and update checks. No physical device, user AVD or user Wine prefix was modified. The original chosen package icon and the distinct UI contract remain pending designer handoff; test packages deliberately retain the baseline graphics.

A separate functional task reported successful published-AppImage playback against its local backend, using an independent profile. Its evidence is `/tmp/wwatcher-desktop-playback-functional.log` and `tests/playback-functional.mjs` in `/home/khugardin/Documents/wwatcher-playback-check`; this task did not rerun or modify those playback tests.

## Agreed UI packaging contract

Designer task confirmed: keep the existing room URL and APIs, append `wwatcher/android` to WebView User-Agent and `wwatcher/desktop` to Electron User-Agent, using these only as layout hints. The web UI owns `data-client` selection. The package file list now includes `setup-assets/**` for the designer's future dark/light videos. Desktop setup UI and Android settings/StudioChrome remain designer-owned.

Launcher assets were copied byte-for-byte from designer commit `778154ba4aea0b8d05197cfccc2be764811c7905`. Android now references `@mipmap/ic_launcher` for standard and round launchers. Source/target hashes are recorded in `native/acceptance/brand-assets-2026-11-29.json`. The source desktop PNG is 508x512; the designer was asked for a final square export rather than changing artwork in this task. New UI snapshots remain pending the separate UI commit.

Designer correction `20c7da7b0db755fcee83814ed80faabaec430ea1` replaces the provisional launcher files. Desktop PNG is now exactly 512x512 and Android legacy densities are 48/72/96/144/192. The corrected pixels and ICO were copied unchanged; the previous size concern is resolved. AndroidX is enabled for the upcoming Material UI integration. Material 1.13.0's [official release requirements](https://github.com/material-components/material-components-android/releases/tag/1.13.0) fit the existing SDK 35/min SDK 26 build; an isolated dependency build probe follows before final UI integration.

## Client-layout runtime contract verified

An isolated 0.2.2/code4 probe (not a published version bump) built successfully with Material 1.13.0, AndroidX, the approved square launchers, and the unchanged Android signing certificate. Release resources, DEX and lint passed. In Android 35 the actual committed HTTPS document reached `readyState=complete`; both WebSettings and JavaScript navigator UA ended with `wwatcher/android`. The runner waits for that committed page because the initial WebView document may still expose the default UA. The requested URL remained `https://170.168.16.240/`; no TLS bypass was used.

The actual Linux AppImage passed the user connection path with `wwatcher/desktop` checked in both the HTTP fixture request and JavaScript navigator. Its ASAR runtime PNG equals the approved designer PNG byte-for-byte, and both native BrowserWindows now use that runtime icon. These are packaging/client-hint checks against the existing screen, not acceptance of the forthcoming designer UI. `setup-assets/**` is enabled; actual dark/light video inclusion and new Android/Linux UI snapshots await the separate UI SHA. Portable evidence: `native/acceptance/client-layout-2026-11-29.json`. The owned AVD was shut down afterward.
