# UI checkpoint — 29 November 2026

Preview: http://127.0.0.1:19832/. `npm run dev:ui` rebuilds on source saves; the loopback-only preview helper reloads open tabs. No public server was changed.

## Implementation

React shell: `ui/app.tsx`; locale rendering: `ui/locale.tsx`; live discovery and visibility controls: `ui/discovery.tsx`. The existing controller in `public/app.js` starts after the shell and retains stable DOM IDs/actions. `npm run build:knowns` generates immutable JS/CSS and `public/ui-build.json`, plus the local desktop setup bundle. Previous local hashes are retained while preview tabs may still use them.

Original MIT Knowns registry sources supply Button/ActionButton, Input, ChatComposer, Menu, Dialog, Sheet, Tabs, Slider, Switch, ThemeToggle, Tooltip, Empty, Alert, Card, Badge and StatusDot. Button source/skin remains stock; the main font and hero action size follow Roman's explicit instructions. Documented adapters preserve stable IDs, external controller ownership, localization and native top-layer portals. Provider menus escape dialog boundaries; Escape closes the menu before its dialog.

The first viewport contains the two-line handwritten question and actions, without a subtitle. The catalogue below uses real SSE discovery data. Creation defaults to private; publication/title edits use the agreed host contract and wait for authoritative server state. No mock room/count is shipped.

## Platform boundaries

Web uses player left / companion right, stacked on narrow screens. Desktop adds a window-filling watch layout and a separate connection/update React view (`ui/desktop.tsx`). Android has a native app bar, bottom room navigation and Material settings bottom sheet. The platform marker is the agreed `wwatcher/android` or `wwatcher/desktop` UA suffix; room URLs and functional actions are unchanged.

UI changes do not replace the functional executor's playback/voice commits. Preserve c71d565 playback hunks and 22fd221 voice work when merging. `tests/browser-smoke.mjs` now uses honest Node polling for RTP; an older async browser predicate was insufficient evidence. Native executor owns packaging/installer/updates. This UI checkpoint still needs real integrated Android/Linux captures and Windows runtime acceptance.

## Current checks

- Unit suite: 58 passed, 0 failed, 5 optional external-source skips.
- Responsive UI acceptance: 320/390/768/1024/1440px. Create/join, invitation errors, source detection/error, keyboard tabs, participant mix controls, clipboard, settings, preference persistence; no overflow or page errors.
- Frontend regressions: original Knowns button geometry/skin, popup escape/clipping, modal ownership, stable nodes, immutable assets and cached reload passed.
- Discovery UI: actual public creation, tile entry gate, participants, title update, private removal and republication passed on exact e1b6e83 backend. RU/EN/ZH, dark/light at390/1440 passed.
- Final native UI runtime and integrated functional media/voice remain separate acceptance steps. Unit/UI success is not a production certification or Roman's visual approval.

## Preview backend

For discovery, the process on19832 uses an exact temporary copy of server/ from e1b6e83 at `/tmp/wwatcher-discovery-preview-e1b6e83`, with public/ symlinked to this worktree. UI tree server files are unchanged. A clean integration must include e1b6e83 from the functional task.

## Asset provenance

Original supplied JPGs, hashes, launcher sizes and derived wordmark/GitHub assets are documented in `docs/assets/brand/manifest.json` and adjacent README; originals were cropped/resized/matted, never redrawn. Native launcher commits:778154b and20c7da7, already handed to packaging.

Exact Devault films: `/art/devault-tiles.mp4` from `u-pa7qt6jf/full-927cce7d.mp4`, `/art/devault-light.mp4` from `u-rbyua4b5/full-359bd6a9.mp4`, supplied by Roman; posters are extracted from those same films. Native setup copies are `native/desktop/setup-assets/dark.mp4` and `light.mp4`.

Fonts are self-hosted with OFL licenses: Onest, Bad Script, regular Playwrite AU SA (no guide lines), LXGW WenKai TC, Noto Sans SC, Geist Mono. Chinese font subsets include current interface strings. Trial SONKO and type-study pages are local experiments and are not included in the checkpoint.

Knowns: https://ui.knowns.dev/r/ (MIT). ascii-reveal0.3.0: https://github.com/quanhoangindex/ascii-reveal (MIT); real dither skeleton/reveal follow resource readiness. Source icons use monochrome Simple Icons marks (CC0). Lucide icons use their shipped ISC license.
