# Room identity restoration

The existing room member token is a reusable, room-bound bearer credential with one active WS per member. Server hostId/hostOnly authority and WS messages are unchanged. A browser document now uses the standard Web Locks API to hold a primary-room lease and a SHA-256-named per-token lease. Bearer values are never lock names or diagnostic output.

Only a primary document remembers its credential in same-origin localStorage. A secondary document gets its own member/voice identity, keeps a session-only secondary marker and cannot overwrite the primary credential. An opener-cloned session cannot reuse an already leased token. Secondary reload after primary close remains secondary. A fresh normal app/browser process can restore the primary credential. Different origins do not share credentials. pagehide releases leases; restoration from BFCache reboots the document through normal initialization. In unsupported/insecure contexts the previous session-only behavior remains; no shared persistent token is used without leases.

The existing GET /api/rooms/:id optionally accepts Authorization: Bearer. It uses the same room-member lookup as WS/Drive. Without a header it preserves legacy behavior; body remains {exists}, with no-store. Valid offline membership returns 200, invalid/wrong-room credentials 403 and missing room 404. Client-side credentials are cleared only for explicit 403/404, never for network failures, timeouts or 503. An invalid credential returns to the ordinary invitation gate, without silently joining or gaining host authority.

Acceptance on the c7e49985 UI/server baseline with this identity overlay and rebuilt assets:

- Real Chromium: primary plus ordinary and opener-cloned tabs keep distinct IDs without code4001 replacement; reload/reconnect preserve IDs; secondary reload after primary close stays a guest; normal browser process restart restores the host; 503/simulated timeout preserve credentials; another origin does not inherit the host; invalid stored credential produces invitation entry with no automatic WS join.
- Real Linux AppImage SHA256 6cccefe3b0cef626bc47a32d45344821dc7aa946423455ac9ae4b25c6c5ea75b: normal window close/new process retains the original active host, hostOnly/public state and host visibility control. Before the overlay, this same packaged client rejoined as a guest.
- Android process restoration remains pending its coordinated test window; desktop results are not Android evidence. The latest renderer-only stage/CSS work must be preserved during integration and npm run build:knowns must regenerate active assets after merging these functional hunks.

Evidence: tests/evidence/identity-2026-11-29.json. Runners: identity-browser-functional.mjs and desktop-identity-functional.mjs. Run them only against an isolated server/profile and record the tested base plus identity overlay. These tests never operate on the user's interactive preview or profile.
