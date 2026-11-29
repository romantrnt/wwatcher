<div align="center">

**English** · [Русский](README.ru.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/lockup-dark.png">
  <img src="docs/assets/brand/lockup-light.png" alt="wwatcher" width="640">
</picture>

**A room and a link. Watch together.**

[Downloads](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1) · [Deploy](DEPLOY.md) · [Build](NATIVE.md) · [Test results](tests/SOURCES-RESULTS.md)

<img src="docs/assets/room.webp" alt="wwatcher room in the browser: one video, shared controls and chat" width="960">

<sub>Actual room with synthetic footage and demo messages.</sub>

</div>

## start here

Open your wwatcher server in a browser, or install the [Android, Linux or Windows client](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1) and enter the same server URL. Paste a video link, create a room, copy the invite and send it to a friend. Play, pause and seek are shared. Video volume, your microphone, and each guest’s voice volume and mute are local controls.

For a first run on your computer:

```sh
npm ci
npm start
```

Open `http://127.0.0.1:8787`. For an invite that works over the internet, set up the [HTTPS backend](DEPLOY.md). The published 0.2.0 clients default to the [public instance](https://170.168.16.240/); you can change the HTTPS server address in settings. No wwatcher account is needed; anyone with the room link can join and control playback.

<details>
<summary><strong>On a phone</strong></summary>

<p align="center"><img src="docs/assets/phone.webp" alt="The same wwatcher room on a narrow phone screen" width="280"></p>

If the browser blocks remote autoplay, tap the local play prompt. You will catch up to the room instead of restarting the video for everyone.

</details>

## what plays

The results below describe the published baseline; newer local acceptance work is not a new release.

| Source | Current state |
| --- | --- |
| MP4, WebM, HLS | Direct links. MP4 and HLS passed the two-browser run. |
| Google Drive | Public playable files up to 64 MiB; playback and seek passed in two browsers. Private files and download warning pages are not supported. |
| Rutube | Main video after advertisements passed play/pause/seek/resume in two Chromium clients. Earlier runs were inconsistent. |
| YouTube | The official example passed play/pause/seek/resume in two Chromium clients. Embed permissions still apply. |
| VK Video | Official integration included; the latest iframe readiness timed out. Playback remains unverified. |

The room server shares playback state and chat, and coordinates voice connections. Video comes from its source, except for the bounded public Drive relay. Voice is peer to peer; some networks require a TURN server. [Current functional acceptance](tests/FUNCTIONAL-RESULTS-2026-11-29.md) · [Earlier source tests](tests/SOURCES-RESULTS.md) · [Release status](RELEASE.md)

## downloads

| Platform | Installer |
| --- | --- |
| Android 8+ | [Signed release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Portable EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). Linux was launch-tested. Android installation and upgrade were checked in an Android 35 emulator; Windows launch was checked under Wine. Physical Android and Windows devices, external-network voice, VPN and TURN relay have not been verified. Windows EXE is unsigned. The room interface supports Russian and English. The first upgrade from 0.1.0 is manual; subsequent releases can be checked inside the app and are verified before installation.

Android launcher: **wwatcher 🍿**. Package ID: `io.github.romantrnt.wwatcher`.

## functional checks

`npm test` runs offline regressions. The current UI scenarios use Chromium, FFmpeg, OpenSSL and an external Playwright module via `PLAYWRIGHT_MODULE`:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/playback-functional.mjs
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/drive-reconnect-functional.mjs
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/voice-functional.mjs
REAL_SOURCES=all PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/sources-live-functional.mjs
```

The first two use explicit media fixtures and disposable local servers. Voice uses real local WebRTC with fake microphones; it measures RTP in both directions, including new connections after reconnect. `VOICE_SIMULTANEOUS=1` tests concurrent microphone activation. The external-source runner uses real providers and exits nonzero when a case cannot be verified; select a comma-separated provider list to rerun individual cases. Advertisements do not count as the main video. Results and platform limits are recorded in the current acceptance report.

### Discovery and online presence

`GET /api/discovery` returns `{onlineUsers,onlineConnections,publicRooms}` without registering a connection. `GET /api/discovery/events` is SSE (`event: discovery`, same JSON). Keep one EventSource per page and close it when the page leaves. Online counts active browser sessions, not authenticated people: signed HttpOnly SameSite=Lax cookie deduplicates SSE, room WS and repeated tabs on the same origin. Different browsers/devices count separately; cookie-less WS clients fall back to their room-member identity. A replaced member socket is counted once. Clean closes update immediately; abrupt network failures disappear when TCP/WS detects them (room WS ping interval 30 seconds). Metrics are per server process, not a multi-node aggregate. SSE has a 1,000-stream cap, 15-second keepalive and slow-client cutoff; snapshots use no-store.

Rooms default to `state.visibility: "private"`, including saved legacy rooms. `POST /api/rooms` accepts optional JSON `{visibility:"public"|"private",title:string}` (4 KiB body, title limited to 80 characters). Existing empty POST remains valid. Only the room host can send WS `{type:"room-visibility",visibility,title?}`; the confirmed state is broadcast and persisted. Switching private immediately removes discovery metadata; the existing invite mechanism remains usable. Public means discoverable, not a new access-control/password system. Catalog entries exist only while a public room has an active participant: `{id,title,participants,source}`. `source` is null or `{type,title,thumbnailUrl}`; its title is a generic provider label and its thumbnail is a trusted YouTube image or null. Source URLs, signed queries, Drive IDs, chat, queue, member names and tokens are never serialized into discovery. Public room titles are host-selected plain text, which clients must render as text.

Run `node --test tests/discovery.test.mjs` and `PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/discovery-functional.mjs`. The latter checks real local Chromium contexts via existing room creation/join, duplicate tabs and close/reconnect; it sends the publication contract directly because this isolated frontend predates the designer's catalog controls. Actual tile/publish UI acceptance requires the integrated UI candidate. External Android/Windows/network/TURN procedure and current infrastructure blocker: [tests/HTTPS-ACCEPTANCE.md](tests/HTTPS-ACCEPTANCE.md).
