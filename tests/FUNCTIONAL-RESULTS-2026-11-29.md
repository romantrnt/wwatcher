# Functional acceptance — 2026-11-29

Worktree: `/home/khugardin/Documents/wwatcher-playback-check`, detached from
`4d14a110f0b2b8d8ce413e0cff4147a60e0b3dad`. The initial main checkout was
`ec30a4f771166f46f9aed94030d88d13777132aa`; that older tree had no queue.
The designer's uncommitted UI and the native executor's worktree were preserved.
No agent was spawned, no release published and no working-server network setting changed.

Machine-readable observations: [functional-2026-11-29.json](evidence/functional-2026-11-29.json).

## Changes and checkpoints

- `f9fcd3c`: a native seek to the elapsed end reports `ended`; the server accepts
  a late end report, keeps the early-end check, and rejects stale source versions.
- `d0e404b`: native `play()` reports autoplay blocking only for `NotAllowedError`.
  Network, unsupported media and interrupted play are no longer disguised as an autoplay prompt.
- `22fd221`: an incoming voice offer uses the negotiated audio transceiver.
  A microphone enabled later attaches to that sender; a pre-created unassociated
  sender no longer leaves a connected session with audio in only one direction.
- `c71d565`: the client accepts overdue ends and reloads a Drive player after WS
  reconnect, obtaining a new ticket for the same source version. Imports of the
  corrected sources/voice modules have a new cache version.

The designer explicitly confirmed that `load()/onState` and `WS welcome` are the
functional executor's zone. These changes preserve DOM IDs, `wwatcher:*` events,
styles, markup, room/RTC message schemas and native IPC.

## Offline and fixture runs

`npm test`: **60 passed, 0 failed, 5 skipped**. The five skipped cases are the
older opt-in provider tests; the actual external run below used
`sources-live-functional.mjs`, which follows the current room creation and invitation UI.
The new offline voice regression checks that an answer negotiates `sendrecv` and
that later microphone activation uses the agreed sender without another offer.

`playback-functional.mjs`: **passed** with two independent browser contexts.
The scenario starts from the home screen and a real room, then exercises HTTP MP4,
late join, shared pause/seek, reload while paused, WS reconnect, HLS queue-next,
one-time automatic next, source replacement and return after both clients leave.
The final return gap is 6.5 seconds after leaving near the end of an 18-second clip,
so the room clock is well past the former three-second end-report window.
The web run also covers a local HTTPS media fixture with a test certificate;
certificate exceptions are confined to those disposable fixture contexts.

`drive-reconnect-functional.mjs`: **passed**, using generated MP4 bytes through the
production room and restricted Drive route with a deliberately slow mock Google response.
This is an offline fixture, not evidence that Google served that file.
Before disconnect: 7 decoded frames. After reconnect: 48 frames, currentTime
1.837811 s, two ticket POSTs and unchanged shared sourceVersion. The old client
failed this scenario with media error 2 and only one ticket.

Logs: `/tmp/wwatcher-playback-web-final.log`,
`/tmp/wwatcher-drive-reconnect-verified.log`.

## Actual external sources

Each case used two independent Chromium clients, ordinary room controls, real
video frames, shared pause, seek and resume. External HTTPS used normal certificate
validation. No provider cookies, private accounts, access bypass or arbitrary proxy
were introduced. These observations cover the named examples, not all videos or
long-term provider availability.

| Source | Public example | Observed result |
| --- | --- | --- |
| YouTube | `M7lc1UVf-VE`, official IFrame API example | Passed again after the final app changes: 68/86 initial frames; seek 10/10 s; resumed video 10.723166/10.723887 s with 133/151 frames. |
| Rutube | `62e86d1b2150c29bc46d8115604633ef` | Main content after ads passed: duration 644.58 s, playback 40.512605/40.548306 s, 294/257 frames, seek 10/10 s and resume. Ad videos were excluded by their different durations. |
| VK Video | `video-233135040_456239150` | Not verified: readiness timed out. No confirmed playback or embed rejection code; the cause is unresolved. |
| Drive | `1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe`, public `small.mp4` | Passed: duration 5.568 s, 20 initial frames each, seek 1.9/1.9 s and resume. An earlier attempt timed out; persistent Google availability is not established. |
| HTTPS MP4 | MDN `cc0-videos/flower.mp4` | Passed: 28 initial frames each, seek 1.7/1.7 s, resume 2.478016/2.477553 s, 108 frames each. |
| HLS | `test-streams.mux.dev/x36xhzz/x36xhzz.m3u8` | Passed: duration 634.634 s, both clients decoding; seek 10/10 s and resume. |

YouTube's failed advertising/telemetry requests did not stop main-video playback.
The initial Rutube test incorrectly reached advertisements; it was corrected to wait
for main content. The initial paused MP4 test incorrectly demanded full preloading
from `preload=metadata`; correcting the harness established real HTTPS playback.
Neither test-harness failure is counted as a provider implementation defect.

Logs: `/tmp/wwatcher-youtube-final.log`, `/tmp/wwatcher-real-sources-resumed.log`,
`/tmp/wwatcher-real-direct-final.log`; VK observations are in
`/tmp/wwatcher-real-sources-functional.log`. The JSON evidence keeps public URLs,
video metrics and domain-only network summaries, not media signatures, tickets or SDP.

## Voice and peer mixing

`voice-functional.mjs`: **passed** both sequential and simultaneous microphone
activation, using real WebRTC transports and Chromium fake microphones on one machine.
RTP statistics are polled with awaited `page.evaluate()` calls. The old async
`waitForFunction(getStats)` pattern could return early on a Promise and falsely pass;
those previous voice results are not independent two-way RTP evidence.

Before the fix, the offerer sent 754 packets and received none. The answering peer
had a live microphone on `mid=null`, while negotiated `mid=0` was `recvonly` without
an attached microphone. Both still displayed connected.
After the fix both peers sent and received packets: the sequential run recorded
58 packets in each direction and nonzero received test-audio energy. After WS
reconnect the test required packet flow on newly created PeerConnections, rather
than accepting a previous connection's counters.

The UI run also confirmed:

- Peer 45% gain and peer mute stay local; the sender microphone remains live and enabled.
- A third peer starts at unity gain, independently of another peer's saved mute.
- Master 50% composes with peer 45% into 22.5%, and with a default peer into 50%.
- Mix settings survive WS reconnect and reload. Reload leaves the microphone off
  until the user enables it; stop/re-enable restores bidirectional packets.
- A simulated `getUserMedia` permission denial leaves the microphone off and
  reports the error. This is not a physical-device permission-dialog test.

Logs: `/tmp/wwatcher-voice-functional-fixed.log` and
`/tmp/wwatcher-voice-functional-simultaneous.log`.

## Platform scope and integration

The actual published Linux AppImage was copied to a disposable directory and run
with its own profile/debug port. With the final local backend it passed the same
playback/queue/reconnect/late-end scenario against an independent Chromium client.
The remote renderer had no `require` or `process`. Its fixture used HTTP; native TLS
policy was kept intact. The original artifact and native executor's profile were unchanged.
Log: `/tmp/wwatcher-playback-late-end-desktop.log`.

Android AVD 5580 was confirmed stopped (`adb devices` empty). The native executor
confirmed that no agreed HTTPS endpoint contains these new frontend commits.
The production APK's HTTPS policy was preserved and no additional AVD was started.
Android playback/RTP for this change, physical Android/Windows devices, native
Windows playback, physical microphone quality, cross-network/VPN/TURN acceptance
and long Drive playback remain unverified. Existing Drive limits remain 64 MiB
and a five-minute media ticket.

These tests use the isolated functional base, not the designer's uncommitted final UI.
For the coordinated result, transfer the functional commits and retain only their
playback/voice hunks in the designer's `app.js`, including import cache versions.
Then run the UI scenarios against the agreed merged frontend and HTTPS target.
No deployment or package publication was performed here.
