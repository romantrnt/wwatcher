# Separate room clients — working checkpoint

The native applications no longer use the remote website as their room interface. The shared remote controller is an opt-in, sandboxed video/room engine; the ordinary website remains intact without `wwatcherClient.attach()`. The verified controller baseline is integration9fb75f3 (identity, playback and voice work belongs to the functional/native executors).

## Desktop

`ui/native/desktop-room.tsx` and its local `native/desktop/room.html/js/css` own the window UI: a permanent queue/source rail, video stage and transport, persistent chat/composer and voice dock, native-client room preferences and individual mixers. Original Knowns primitives and the approved fonts/materials are retained. Keyboard playback/seek, mute, fullscreen, Ctrl/Cmd-K source focus and Ctrl/Cmd-Shift-M voice avoid editable controls. Stage bounds are measured locally; the sandboxed WebContentsView renders video only. Main/preload/IPC, packaging and system commands belong to the release executor.

The renderer preserves chat drafts and scroll across500ms snapshots. Command errors persist until another action or dismissal. Per-peer gain and mute compose against one desired value and are serialized until the snapshot agrees; a stale poll cannot reset a rapid45%→mute→unmute sequence. Seek carries the version captured at the start of the gesture. Transport pending feedback does not invent a successful server state.

## Android

`RoomScreen.java` is a real native FrameLayout with Material navigation, sliders, text fields, buttons, sheets and dialogs. Chat, queue and people are native pages; video stays in the Main-owned WebView stage. A source sheet, independent participant mixer, room preferences, invite and root Back/leave confirmation are native. Compact widths use a navigation bar; expanded widths use a rail and split video/page workspace. IME/small-height mode gives the composer space; fullscreen has native exit controls. Snapshot rendering retains fields, focus, draft and scroll. MainActivity alone owns navigation, guarded JavaScript, permissions, SSL, activity lifecycle and system sharing.

The theme wrapper remains Activity-backed, so native dialogs retain the correct window token. System bars use the same presentation context. No remote HTML, JS or media URL is rendered into a native text field from a snapshot.

## Fish, assets and languages

The exact supplied dark/light Devault films remain full-window atmosphere. Desktop uses local video; Android uses a decorative TextureView/MediaPlayer with the same local files and poster fallback. Reduced motion uses posters; background/detach/fullscreen stop unnecessary ambient work. Native attach pauses and unloads the remote website's decorative film; the media/provider/voice engine is unaffected.

`scripts/native-room-assets.mjs` derives package copies from canonical `public/art`, and the schema generator copies the canonical v1 JSON schema into package assets. UI icons derive from the approved Lucide package or monochrome Simple Icons; branding is unchanged. Noto Sans SC includes288 actual UI glyphs, verified with fontconfig with no missing characters. RU/EN/中文 copy is shared and generated through the existing native-copy pipeline.

## Verification status

- Native bridge/schema lifecycle/privacy/stale-input tests and rapid desired-mix tests passed; native-copy tests passed.
- Ordinary web frontend regressions passed after introducing the opt-in bridge.
- The release executor independently launched the working desktop UI in real Electron45, with real video frames, source/play/pause/seek, chat/draft and both1280/800px layouts. Exact-window Xvfb captures include the actual engine view; CDP/capturePage alone does not composite that child view.
- The first working Android RoomScreen compiled against API35/Material1.13. Final updated native runtime, fast-mix gestures, IME, Back, landscape, locales/theme and packaged AppImage/EXE checks remain required. Working captures and an earlier settled mixer pass do not close the subsequent rapid-gesture race.
- This checkpoint is not a release, physical-device certification, public deployment or Roman's visual approval. His manual Android window was not modified.
