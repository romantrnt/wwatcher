# Local native candidate 0.2.7

Source checkpoint: `f832e56ecf64b56b350ea54c25ddaad6f39817a3`. Original integration base: `4d14a110f0b2b8d8ce413e0cff4147a60e0b3dad`. Detached native worktree; production, published release and manual Android profile untouched.

Packages are in `dist/native/room-candidate-f832e56/packages/`. The archived source changes version constants only to 0.2.7/code9/tagv0.2.7-rc.1; these are QA fixtures, not published release links. Production update trust and application IDs are unchanged.

## Checks

- Offline tests: 87 passed, 0 failed, 5 opt-in skipped.
- Android release and androidTest built offline; existing release signer retained; release non-debuggable. No installation/runtime claim.
- Actual AppImage, own authenticated Xvfb/profile/backend: create/chat/draft, real HTTPS MP4 decode, native pause/seek, 1280×820 and800×600 geometry PASS. Both actual composite images personally viewed; designer reviewed and found no new visual blockers.
- Actual portable EXE under Wine11/private Xvfb: create/chat/real HTTPS MP4 decode/pause/seek, RU/EN/中文 and host authority retained after normal process restart PASS. Not physical Windows. Authenticode unsigned.
- Actual payload update fixtures: unsigned/modified metadata and rollback rejected; corrupted bytes rejected/cleaned for all three platforms; AppImage atomic replacement + original backup/profile marker preserved. Ephemeral manifest key only in memory. Android PackageInstaller and native confirmation UI not run.
- Independent exact-source inspector/media/authoritative save and raw whitespace chat ACK proofs are merged; see JSON for their tested SHA. Do not transfer their full scope to new package runtimes.

## SHA256

- `wwatcher-0.2.7-android-release.apk`: `c4b78d51a3eaf963b2105c4d99fd6a831d833e777a96b78f939a471072608b20`
- `wwatcher-0.2.7-linux-x86_64.AppImage`: `945e9bb68c7dff30bc13e1bc6122c538421026d2dcadfbaa855328a83962e52f`
- `wwatcher-0.2.7-win-x64.exe`: `f3a931883557a967fde3d6e5d003fe205b44989913af5655c3f925b111ab4905`

## Remaining acceptance

- Latest Android native RoomScreen installation/runtime, IME/Back/rotation/locales/media/voice and installer upgrade need explicit handoff of manual emulator5582; no answer or permission inferred
- Physical Android and Windows not tested
- Public trusted HTTPS candidate blocked by unavailable VPS administrative access; production untouched
- External networks/VPN/TURN relay not verified; no configured authorized TURN
- Native provider VK fallback disabled; unstable public DOM controller probes are not support

Real captures: [Linux1280](screenshots/linux-room-027-1280.png), [Linux800](screenshots/linux-room-027-800.png), [Windows EXE under Wine/中文](screenshots/windows-room-027-wine-zh.png). Full qualified evidence: [JSON](room-packages-027-2026-11-29.json).

## Android continuation after explicit emulator handoff

On the same disposable AVD5582, code7→code9 update via `adb install -r` succeeded without uninstall/data clear; previous and new production signer match and preferences bytes remained identical. Normal native settings connected to the isolated HTTPS19847 candidate; ordinary native Create reached the new Material room. See [qualified Android upgrade evidence](android-upgrade-027-2026-11-29.json).

A confirmed 320×640 layout blocker remains: bottom navigation is not visible and Videos wraps. The UI owner is preparing a focused fix. Playback/reconnect/chat/RTP were handed to the existing functional worker and are not yet claimed as passed. This continuation supersedes the earlier installation-pending status only; physical-device and external-network limitations remain. The candidate manifest has now also been signed and verified with the unchanged protected update key locally. Nothing has been published.
