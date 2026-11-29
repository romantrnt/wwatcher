# Independent discovery UI acceptance, 2026-11-29

PASS on local preview `http://127.0.0.1:19832` with UI `52237971a085643b72464dcfc782108400d97208` and server `e1b6e83020fbd455ea7ad503fbd3b53acfe6734f`. Designer worktree was read only; the test and evidence are in the separate functional worktree. Preview public symlink resolved to wwatcher-next/public; its HEAD remained the stated UI SHA before/after the run. The actual preview server files matched the committed e1b6e83 files by SHA-256:

- server/index.mjs: `dfb4c53e6d09e725614de990830444cf2243335bf987ac71a5e916c411b8c13d`
- server/discovery.mjs: `298db253d9073dc8b4624199e95c25b2e8ecfe59013c642c25dd801f88496657`

The independent runner uses ordinary UI buttons, source form, room settings, catalog links and invitation gates. It sends no publication/state commands directly. Passed:

- New room defaults private; its title field is hidden and no catalog tile appears.
- Host settings publish and rename with server acknowledgement. HTML-like title is rendered as text.
- YouTube selection through the source dialog exposes only approved catalog metadata; its trusted thumbnail loaded at natural width 480. This is a preview check, not a playback claim.
- A duplicate landing tab changed connections 4→5 while users stayed 3.
- Catalog link opens the ordinary invitation gate, joining updates live tile participant count to two.
- Guest publication controls are disabled and no save action exists.
- Host Private removes the tile through SSE; private invitation and reload remain usable.
- Republish/rename updates the tile. Explicit Public/title creation also works; closing its last participant removes that tile.
- Visible online summary matches server snapshot. Final other-user baseline is unchanged: 1 user/1 connection before and after our clients. Shared preview totals are not presented as isolated zero-baseline counts.
- No page JavaScript errors.

Evidence: `tests/evidence/discovery-ui-2026-11-29.json` (no private invitation URLs/tokens).

```sh
WWATCHER_BASE=http://127.0.0.1:19832 \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
node tests/discovery-ui-functional.mjs
```

The duplicate-tab delta assumes no unrelated concurrent connects/disconnects during that short assertion; a shared preview can otherwise legitimately change totals. This run had no such interference.

Scope: local Chromium UI integration only. It does not establish playback/RTP on this UI SHA, since the candidate does not yet include the functional app.js/voice changes. Preserve c71d565 and 22fd221 during integration and run the corresponding functional runners there. No Android/Windows/VPN/TURN or production acceptance is claimed. Designer's own locale/theme/layout matrix remains separate from this functional evidence. README was not modified.
