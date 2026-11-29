# UI checkpoint — 29 November 2026

Preview: http://127.0.0.1:19832/. `npm run dev:ui` rebuilds on source saves; the loopback-only preview helper reloads open tabs. No public server was changed.

## Implementation

React shell: `ui/app.tsx`; locale rendering: `ui/locale.tsx`; live discovery and visibility controls: `ui/discovery.tsx`. The existing controller in `public/app.js` starts after the shell and retains stable DOM IDs/actions. `npm run build:knowns` generates immutable JS/CSS and `public/ui-build.json`, plus the local desktop setup bundle. Previous local hashes are retained while preview tabs may still use them.

Original MIT Knowns registry sources supply Button/ActionButton, Input, ChatComposer, Menu, Dialog, Sheet, Tabs, Slider, Switch, ThemeToggle, Tooltip, Empty, Alert, Card, Badge and StatusDot. Button source/skin remains stock; the main font and hero action size follow Roman's explicit instructions. Documented adapters preserve stable IDs, external controller ownership, localization and native top-layer portals. Provider menus escape dialog boundaries; Escape closes the menu before its dialog.

The first viewport contains the two-line handwritten question and actions, without a subtitle. The catalogue below uses real SSE discovery data. Creation defaults to private; publication/title edits use the agreed host contract and wait for authoritative server state. No mock room/count is shipped.

## Platform boundaries

Web uses player left / companion right, stacked on narrow screens. Desktop adds a window-filling watch layout and a separate connection/update React view (`ui/desktop.tsx`). Android has a native app bar, bottom room navigation and Material settings bottom sheet. The platform marker is the agreed `wwatcher/android` or `wwatcher/desktop` UA suffix; room URLs and functional actions are unchanged.

UI changes do not replace the functional executor's playback/voice commits. Preserve c71d565 playback hunks and 22fd221 voice work when merging. `tests/browser-smoke.mjs` now uses honest Node polling for RTP; an older async browser predicate was insufficient evidence. Native executor owns packaging/installer/updates. The final locale/empty-room UI still needs the native executor's new integrated Android/Linux captures. Earlier real Android release, Linux AppImage and EXE-under-Wine runs exist, but do not certify this latest candidate or physical Windows.

## Current checks

- Unit suite: 61 passed, 0 failed, 5 optional external-source skips.
- Ordinary empty creation: six Chromium web/Android-UA/desktop-UA private/public paths open without a source dialog or source autofocus. Explicit Add Video opens it; creation with a URL decodes the real video. UA layout checks are not native package execution.
- Shared native copy: RU/EN/中文 dictionaries, exact OS prompt keys, safe template substitution and CJS/ES agreement. Native desktop renderer locale menu/update states pass all three languages. Native integration/persistence are checked separately.
- Clean transparent ww favicon verified in real Chromium light/dark browser tabs. The favicon does not replace the package launcher or wordmark.
- Responsive UI acceptance: 320/390/768/1024/1440px. Create/join, invitation errors, source detection/error, keyboard tabs, participant mix controls, clipboard, settings, preference persistence; no overflow or page errors.
- Frontend regressions: original Knowns button geometry/skin, popup escape/clipping, modal ownership, stable nodes, immutable assets and cached reload passed.
- Discovery UI: actual public creation, tile entry gate, participants, title update, private removal and republication passed on exact e1b6e83 backend. RU/EN/ZH, dark/light at390/1440 passed.
- Final native UI runtime and integrated functional media/voice remain separate acceptance steps. Unit/UI success is not a production certification or Roman's visual approval.

## Preview backend

For discovery, the process on19832 uses an exact copy of server/ from e1b6e83 at `dist/ui-preview/backend-e1b6e83`, with public/ symlinked to this worktree. Transient user services `wwatcher-ui-preview19832` and `wwatcher-ui-watch19832` keep the local preview and save/rebuild loop alive across tool disconnects; they are not enabled for boot or public deployment. UI tree server files are unchanged. A clean integration must include e1b6e83 from the functional task.

## Asset provenance

Original supplied JPGs, hashes, launcher sizes and derived wordmark/GitHub assets are documented in `docs/assets/brand/manifest.json` and adjacent README; originals were cropped/resized/matted, never redrawn. Native launcher commits:778154b and20c7da7, already handed to packaging.

Exact Devault films: `/art/devault-tiles.mp4` from `u-pa7qt6jf/full-927cce7d.mp4`, `/art/devault-light.mp4` from `u-rbyua4b5/full-359bd6a9.mp4`, supplied by Roman; posters are extracted from those same films. Native setup copies are `native/desktop/setup-assets/dark.mp4` and `light.mp4`.

Fonts are self-hosted with OFL licenses: Onest, Bad Script, regular Playwrite AU SA (no guide lines), LXGW WenKai TC, Noto Sans SC, Geist Mono. Chinese font subsets include current interface strings. Trial SONKO and type-study pages are local experiments and are not included in the checkpoint.

Knowns: https://ui.knowns.dev/r/ (MIT). ascii-reveal0.3.0: https://github.com/quanhoangindex/ascii-reveal (MIT); real dither skeleton/reveal follow resource readiness. Source icons use monochrome Simple Icons marks (CC0). Lucide icons use their shipped ISC license.

## Latest handoff

Product UI: `e7722ec8eb2c71737505c7d3606c217362b0774c`, after native locale/composer fix `d12e648`. Native Back contract is `window.wwatcherUI.back():boolean`; true consumes a UI layer, false permits the native fallback. Keep the native executor's origin-scoped bridge and timeout. The native shell owns connection/update/language settings; media, chat and queue still use the shared renderer. Do not label those surfaces fully native Views.

Fresh web captures and captions: `docs/ui-acceptance/2026-11-29/web-captures.json`. They show the real Chromium renderer and decoded CC0 media on the local candidate, not production or a native package. Latest package locale, full-process host-right persistence, complete Android RTP and physical Windows remain separate checks.

## Stage contrast follow-up

A real Linux AppImage light capture exposed inherited dark ink during the dither reveal of the permanent black video stage. The stage now explicitly inherits its own light foreground and uses RGB equivalents of the same neutral Knowns tokens, which the ASCII rasterizer can parse. The normal stock component geometry is unchanged. `stage-contrast.json` and the empty/loading captures verify both actual themes; the loading status name follows RU/EN/中文. UI loading is toggled through the presentation event for this focused check, not claimed as a network playback test.

The functional executor subsequently confirmed a cold-restart host-role failure in the native candidate. It remains a release blocker owned by that task; no identity/protocol change is included in this design tree. Earlier locale and appearance passes do not establish role persistence.

## Native Android palette follow-up

Actual code7 Android screenshots show readable light/night native settings and RU/EN/中文 persistence; the default exposed-dropdown container still carried a lilac Material surface. The language dropdown now uses neutral day/night popup, selected-item and ripple resources. Its end-icon accessibility name is translated through the same native dictionary. The existing Material control, row geometry, callbacks and native locale bridge are retained. Exact Material1.13.0 binary methods were checked, XML parsed and native-copy tests passed. This palette change requires the native executor's next APK build and actual popup captures before visual acceptance; code7 screenshots prove the preceding state only.

## Consistent landing entry dialogs

Both hero actions now open the same Knowns Dialog through the shared helper. Join retains its original title, explanation, invitation field, validation, submit and Back action; it no longer replaces the hero with the old inline card. Both paths share backdrop, native top-layer behavior, animation, Escape/outside/close handling and focus restoration. First focus skips hidden fields. Reduced-motion hero presses keep their scale fixed.

`tests/landing-dialogs.mjs` compares real mouse presses, Enter/Space, touch, focus, all close paths and the UI Back contract at1440/390/320px with regular/reduced motion. Both press curves and dialog/backdrop motion match; invalid invitation behavior and a real two-participant invitation round trip passed. `landing-dialogs.json`, `landing-invitation.json` and desktop/mobile captures record those checks. Frontend regressions also passed. No AppImage process was opened or interrupted.
