# Actual native inspector with continuously decoded media

Exact source `6ce5487a89b1b24a55a90f89df43b25d2a24566d`, separate immutable git archive/private authenticated Xvfb/profile/local room server. Twelve runtime fingerprints match the candidate. The one focused P2 scenario passed on actual source Electron plus a separate Chromium guest; old core and three fast-voice repetitions were not run. Standard ignored HLS dependency was generated; no product/native/UI files were changed.

A real120-second H264 MP4 fixture plays throughout, using only owned-process media.example mapping. Participants inspector leaves the actual WebContentsView visible, bounds x280/y118/652×590, with main frames74→90. Rapid gain45→mute→unmute takes225 ms without UI45% wait; master50 gives actual voice audio0.225/unmuted. Main video remains playing with frames96→112. Settings/pending frames119→135; after an unconfirmed save frames291→306 and position12.579/120 s. The clip is far from ended; decorative ambient video is never counted.

Chat has real server-accepted history, not injected snapshots. The original composer and log nodes stay connected and identical while hidden by the inspector. Draft `Draft remains during inspector` and scrollTop120 survive, including a real guest message arriving while the inspector is open. Returning from settings also preserves them. No modal dialog is present for the participants inspector.

## Authoritative access acknowledgement

The native context uses Playwright's documented routeWebSocket/connectToServer passthrough to the actual room server. The positive test delays one genuine server state frame with the requested exact title/visibility; payloads are not modified or forged. The real backend already reports public while the native engine still reports private and UI remains pending. Forwarding the unchanged frame produces Saved only after the exact authoritative snapshot arrives.

The negative test closes only the owned WS before a second save reaches the backend. After reconnect the server title remains unchanged, and the UI times out to «Изменения не подтверждены», not Saved. This is an actual connection-loss/unacknowledged-save fault test; server FORBIDDEN was not forced by role mutation, malformed requests or fake replies. It is not an external-network acceptance. Main video and native view remain active throughout.

## Separate chat defect and harness notes

An accepted message ending in a raw space is displayed in history but remains in the native composer: the pre-fix callback compares raw draft against trimmed submitted text. This was recorded in `inspector2/failure-local-ui.png` and handed to the UI/native owners. The focused media/inspector case uses trimmed history messages so it can complete; this does not close the whitespace defect. Saved fix949172d captures the exact raw draft before awaiting acknowledgement and preserves later edits; its integrated runtime still needs its own focused chat-only check. The immutable6ce archive was not patched.

The first harness attempt clicked a stale Play button during URL autostart, toggling the clip to pause. The runner now waits for actual frames or the normal local-unlock state without an extra toggle. This was a startup synchronization correction, not an inspector/media product change.

## Deliverables

Runner: `tests/native-inspector-media-functional.mjs`, launched via `native-private-x11.mjs` with the same explicit candidate/artifact/Playwright variables as previous native tests. Evidence: `tests/evidence/native-inspector-6ce-2026-11-29.json`. Full local log: `/home/khugardin/Documents/wwatcher-functional-checks/native-6ce5487/inspector3.log`. Offline archive suite:88 passed/0 failed/5 skipped. All owned Electron/Xvfb instances were closed and the native owner notified. No deployment, package rebuild, Android5582, Roman preview19843 or user-profile operations occurred. Package/Android/Windows/physical-microphone/independent-network/TURN acceptance is not implied.

Follow-up: `NATIVE-CHAT-6A93018-2026-11-29.md` records the one actual native accepted raw-whitespace case passing on integrated6a93018. The6ce failure is retained as before-fix evidence; this desktop source chat defect is closed only for the explicitly tested newer candidate.
