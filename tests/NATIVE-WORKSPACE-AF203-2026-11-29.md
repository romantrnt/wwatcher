# Independent local native workspace acceptance

Exact source: `af203dbdf0ddcda90ce0f8bda33f98824489cf93`, exported into a separate git archive. Eleven runtime file fingerprints match the candidate, including local room HTML/JS/CSS, main/preload/room host and shared engine/server. Only test runners and the normal ignored HLS vendor dependency were added. Native worktree/product/UI files were not edited.

This uses real source Electron45.5.0/Chromium156.0.8078.109 on an owned authenticated Xvfb display, and separate Chromium153.0.8010.52 as guest. It is the new local `file:room.html` workspace with separate stage-only WebContentsView, not the previous AppImage or responsive web. Local room state/profile/display are isolated. The user's Android5582, preview19843 and Roman profiles were not used or closed. All owned Electron/Xvfb instances exited.

## Passed on the exact source

- Ordinary local-native empty create; local workspace has no Node globals and the remote engine has no privileged desktop bridge.
- Native source form/Play with actual MP4 fixture decoding; separate web late join. Measured positions1.155900/1.137983 s.
- Native Pause and pointer seek propagate while paused; engine WS reconnect followed by native resume.
- Native queue add/next to real decoded HLS fixture; manual source replacement.
- Native host-only/public controls confirmed by server snapshots; web guest controls disabled.
- Full ordinary native window close/process exit and new process with the same isolated profile/room URL restore host, host-only/public state and host settings controls.
- Native microphone control and web guest produce awaited inbound/outbound audio RTP. Microphones are simulated; this is not physical audible conversation proof.

The first fixture attempt used a localhost media URL and was correctly rejected by product validation. The runner now uses media.example mapped only inside its owned test browser processes, like the earlier fixture runner. No system resolver/network setting or product validation was weakened. A later stop at the settings Save button was a test locator scoping error and was fixed before the successful role/restart check.

## Confirmed release blocker: fast native mixer actions

After a native pointer gesture, actual engine audio volume becomes0.45 while the local member row still shows100% until the next snapshot. An immediate mute click uses stale `m.gain=1` from the Members callback and sends a complete peerMix object, restoring gain100% while muting. Master50% then produces actual0.5 rather than0.225. The candidate's UI code passes both gain/muted from the current snapshot in either callback; the native host polls every500 ms.

The ordinary fast path failed and is retained as a failure. The separate settled diagnostic explicitly waits until the row shows45% before mute; it passes actual0.225/muted, new peer connections after WS reconnect with two-way RTP, retained mix and microphone-off. Its pre-mute measurement records `engineGain:0.45, displayedGain:"100%"`. This wait is test synchronization for remaining checks, not a product fix or acceptance of fast controls. The blocker was handed to the UI owner and native integrator; their files were not taken over.

## Deliverables and limits

`native-workspace-functional.mjs` drives ordinary local native controls plus web guest. `native-private-x11.mjs` creates an authenticated owned display and tears down only its own process. Set `WWATCHER_NATIVE_ARTIFACT_DIR`, `WWATCHER_CANDIDATE_SHA`, `PLAYWRIGHT_MODULE`, optionally `WWATCHER_NATIVE_TOOLCHAIN`, and run the wrapper with the functional script path. `WWATCHER_NATIVE_VOICE=1` enables voice; `WWATCHER_NATIVE_VOICE_ONLY=1` runs only a new-room voice check. `WWATCHER_NATIVE_SETTLED_MIX=1` is the explicitly weaker settled diagnostic; leave it unset for fast-mute regression acceptance after the UI fix.

Sanitized evidence: `evidence/native-workspace-af203-2026-11-29.json`. Full logs under `/home/khugardin/Documents/wwatcher-functional-checks/native-af203db/`: `run3.log` (core PASS, fast mixer FAIL), `voice-settled.log` (remaining voice PASS), and `product-fingerprints.json`. Playwright local-workspace screenshots do not include the separate WebContentsView composition and must not be used as full-window playback captures.

Exact archive `npm test`:85 passed/0 failed/5 skipped. New native UI mixer requires correction/retest. Packaged AppImage, AndroidRoomScreen/APK, Windows, real microphones, external sources in this new workspace and independent networks/VPN/TURN are not established by this pass. Previous web/AppImage acceptance is not substituted for those cases.

Follow-up: `NATIVE-FASTVOICE-CA34-2026-11-29.md` records three real fast-path passes after the integrated UI fix, without the settled flag. The af203 failure remains preserved as the before-fix evidence; its blocker is closed only for the explicitly tested ca34 Linux source candidate.
