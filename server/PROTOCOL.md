# room protocol

Start `node server/index.mjs`. Default bind `127.0.0.1:8787`; set `HOST=0.0.0.0` only behind a configured HTTPS reverse proxy, or deliberately for LAN testing. Each browser loads media from its source except for the bounded public Google Drive relay.

## HTTP

- `GET /api/health`: `{ok:true}`.
- `POST /api/rooms`: creates a private-by-invite room, returns `{roomId,memberToken,roomUrl}`. Save memberToken locally, **not** in invite URL.
- `/`, `/r/<id>`, `/room/<id>` serve the same SPA. The room ID is a 144-bit cryptographically random invite secret. Anyone with that link can join, chat, control playback, and signal an active peer.
- Assets are served from `public/`. No directory listings.

## WebSocket

Connect `/ws?room=<roomId>&token=<optional remembered memberToken>`. Without token, the server assigns a new member identity. On reconnect with token, previous socket of that identity is closed (code 4001), so the old socket must not auto-reconnect indefinitely. Unknown tokens/rooms and foreign browser origins are rejected during upgrade.

Server welcome:

```json
{"type":"welcome","roomId":"…","clientId":"…","memberToken":"…","participants":[{"id":"…","name":"зритель"}],"chat":[],"serverTime":100000,"state":{"source":null,"sourceVersion":0,"playing":false,"position":0,"updatedAt":100000,"version":0}}
```

All times are epoch milliseconds, positions seconds. For a playing state at estimated server time T, desired position is `position + max(0, T - updatedAt) / 1000`. Estimate server clock using ping round-trip, never assume both device clocks match.

Client messages:

- `{type:'ping',clientTime}` → `{type:'pong',clientTime,serverTime}`.
- `{type:'request-state'}` → current state.
- `{type:'rename',name}` → presence update; trimmed to 32 chars.
- `{type:'set-source',source:{type,url,id?,title?}}`; type one of youtube/rutube/vk/direct/hls/drive. Source selection resets position and pauses, increments sourceVersion.
- `{type:'play'|'pause'|'seek',position,sourceVersion}`; sourceVersion is required and stops old player events from altering the next source. Seek preserves paused/playing state. Mutations broadcast `{type:'state',state,reason,actorId,serverTime}`; discard older state versions. State application must not echo playback events into another mutation.
- `{type:'chat',text}` → broadcast `{type:'chat',id,senderId,name,text,at}`. Max 1000 chars. Latest 80 messages included in welcome. Render names/chat/title using textContent, never innerHTML.
- `{type:'rtc',targetId,data:{description:{type:'offer'|'answer',sdp}}}` OR `{type:'rtc',targetId,data:{candidate:RTCIceCandidateInit|null}}` → target only receives `{type:'rtc',fromId,data}`. Same active room only. This is signaling, not an audio relay; clients must implement WebRTC and configure STUN/TURN separately if needed.

`{type:'presence',participants:[{id,name}]}` updates on connect, disconnect, rename.
`{type:'error',code,message}` reports invalid input without mutating state.

## Bounds and deployment

- 12 concurrent participants, 100 identities per room, 1000 rooms, 20 new rooms/minute/IP.
- 16 KiB socket payload, 40 messages/second/socket, 30-second heartbeat.
- Idle empty rooms expire after 24h. State/chat are memory-only unless WWATCHER_STATE_FILE is set. With storage enabled (as in Compose), reconnect tokens, invite IDs, playback position and chat survive a restart; active playback restores paused. Drive tickets are never persisted. Use one process per state file. No media or user accounts stored.
- HTTP(S) URLs only; credential-bearing URLs and local/private IP literals rejected. This is input hygiene, not a proxy SSRF claim: the service never fetches source URLs. It does not guarantee that every accepted URL is playable.
- Same-origin browser HTTP/WS only. `ALLOWED_ORIGINS` is an exact comma-separated allowlist for additional frontend/native wrapper origins; do not set wildcards. Non-browser clients with no Origin can connect with an invite.
- IP limits use the TCP peer (not untrusted forwarded headers). Behind one reverse proxy, all users share that quota until an explicit trusted-proxy policy is added.
- HTTPS/WSS required outside local development. Do not expose this process directly as an internet deployment without TLS, upstream traffic limits, and the intended origin configuration.

## Queue and control modes

- `welcome.hostId` is the identity of the room creator. It is not a credential. `state.queue` contains up to twenty `{id,source,addedBy}` entries. `state.hostOnly` defaults to false.
- `queue-add` validates a source. In an empty room it selects that source; otherwise it appends it without changing the playhead. `queue-play` selects by ID, and `queue-next` consumes the head. Both require the current `sourceVersion`. `queue-remove` is available to the host and, in shared mode, to the participant that added the item.
- The host can send `room-controls` with a boolean `hostOnly`. Disabled guest controls are also rejected at the server. `source-ended` checks the source generation and proximity to the reported end, and can advance the head only as an authorized controller.
- Mutations are all broadcast, including queue edits. Host, preferences for shared control, and queue survive server restarts. Nickname, language, theme, and volume are local web preferences; no account is created.
