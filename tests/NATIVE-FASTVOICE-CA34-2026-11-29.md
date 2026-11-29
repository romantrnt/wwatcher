# Focused fast native voice regression

Exact rebuilt integrated candidate: `ca34d71bbc9a3c51ca9f1116ce0ec24dbdadf8bb`, including the preserved UI fix4e3643b and native host/backend/identity hooks. Twelve runtime fingerprints in the separate git archive match the candidate, including the compiled local room UI and native-peer-mix reference. Product/native/UI files were not changed by this check.

**Three of three actual source Electron runs passed**, on a private authenticated Xvfb with a separate Chromium guest, each using a fresh owned profile and local room. Only voice-only room entry and voice controls were run; the already accepted core playback/queue/role/restart cases were not repeated. Microphones are simulated.

In each run, ordinary keyboard Home/PageUp/ArrowRight selects45%, followed immediately by native mute then unmute. There is no UI45% wait and no settled flag; the runner rejects settled mode when the fast flag is selected. The whole gesture sequences measured410/449/459 ms. Actual engine audio reaches0.45/unmuted, guest gain remains1. Master50% then yields actual0.225; a further native mute preserves0.225. Fresh peer connections after WS reconnect have awaited two-way RTP, retain the local gain/mute/master composition, and native microphone-off succeeds. No page errors were observed.

This closes the previously reproduced af203 desktop stale-snapshot mixer blocker **for this tested Linux source candidate**. It does not establish Android behavior, packaged AppImage/EXE behavior, physical audio, separate networks or relay TURN. The existing manual Android5582, Roman preview19843 and user profiles were not touched. All owned Electron/Xvfb processes exited.

An initial attempt selected49% because the pointer helper measured the new peer row's parent rather than its actual track. Audio and UI both retained49%/unmuted; this was a geometry error in the test, not a recurrence of gain resetting to100%. Those measurements are excluded from the three passing repetitions. Selecting the exact value with ordinary keys fixed the harness without adding a wait or changing product code.

Runner flags: `WWATCHER_NATIVE_VOICE=1 WWATCHER_NATIVE_VOICE_ONLY=1 WWATCHER_NATIVE_FAST_VOICE=1`; leave `WWATCHER_NATIVE_SETTLED_MIX` unset. Supply candidate/archive, explicit owned artifact directory and Playwright module as in the native workspace report. Execute `tests/native-private-x11.mjs tests/native-workspace-functional.mjs` from the isolated candidate archive. Full local logs: `/home/khugardin/Documents/wwatcher-functional-checks/native-ca34d71/fast-key-{1,2,3}.log` and matching result directories.

Sanitized evidence: `evidence/native-fastvoice-ca34-2026-11-29.json`. Independent full archive `npm test`:87 passed/0 failed/5 skipped. No deployment or package publication occurred.
