# Shared HTTPS candidate acceptance

Status 2026-11-29: BLOCKED externally. Native executor confirms no agreed candidate hostname, valid Android-trusted TLS chain, integration/frontend SHAs or TURN parameters have been supplied. Published production is not this candidate. Local Chromium/AppImage evidence in FUNCTIONAL-RESULTS-2026-11-29.md does not establish Android, Windows, separate-network, VPN or TURN acceptance.

Coordinator/infrastructure owner supplies an isolated HTTPS + WSS origin containing the reviewed integrated commits, full integration and frontend SHAs, isolated room state, and TURN URLs/transports/expiry. Credentials stay outside Git/logs. Use existing API/WS paths and native URL settings; no TLS bypass or production/network changes. Native emulator 5580 requires an agreed time window; preserve its installed upgrade/profile. An emulator is not a physical Android. Wine is not Windows.

Use one actual Android device and one actual Windows client on independent networks (for example mobile data and fixed broadband). Document device/OS/app versions and actual networks separately. For Android developer builds expose the WebView CDP endpoint through authorized adb forwarding; release builds without debugging need manual observation or a separately agreed instrumented candidate. On Windows use an isolated desktop profile/debug port. CDP endpoints must stay local or inside an authorized SSH/adb tunnel, never publicly exposed.

On EACH client, run the following with its own local/tunnel CDP endpoint, same candidate room, reviewed full SHAs and honest device/network labels:

```sh
TARGET_URL=https://candidate.example/r/ROOM \
CDP_ENDPOINT=http://127.0.0.1:9222 \
INTEGRATION_SHA=FULL_40_HEX_SHA FRONTEND_SHA=FULL_40_HEX_SHA \
CLIENT_LABEL=android-physical NETWORK_LABEL=mobile-data \
CHECK_SECONDS=180 PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
node tests/https-client-acceptance.mjs > client-evidence.json
```

Runner navigates an existing client, installs a peer observer before application startup, and samples awaited getStats. Join the room and enable microphones through ordinary UI. Both users must speak and hear one another: packet growth alone does not prove audible output. Record both client reports. Each report must show inbound AND outbound packet growth on the same connected peer. Device/network labels and supplied SHAs are operator attestations, not automatic verification of deployed code. Verify deployment SHAs against build records before running.

Exercise start/pause/seek from both devices, late join, queue advance/source replacement, reconnect and Drive ticket refresh. For embedded providers record visible main-video motion and each timeline; parent DOM video samples cannot see cross-origin player frames. Confirm microphone stop/re-enable, per-peer volume/mute, independent third listener, master volume and preferences after reconnect. Repeat with the Android app background/foreground and real permission denial. Use publicly playable samples from sources-live-functional.mjs; denied embeds remain denied, not a pass.

Repeat on an authorized VPN client network without changing the working server network. For TURN run REQUIRE_RELAY=1: the runner fails unless an active selected pair contains a relay candidate. Merely configuring TURN, seeing a candidate, or running two clients on one host does not prove relaying. If the network still selects a direct route, record that the relay case is unverified and arrange a controlled client/network condition that requires TURN with the infrastructure owner; do not silently alter production ICE policy. Retest UDP and TCP/TLS transports required by the infrastructure contract. Capture sanitized route type/protocol and packet deltas only: never ICE addresses, SDP, TURN credentials or private room URLs in public reports.

The runner itself has been syntax-checked locally; no remote-device acceptance is claimed. It only checks transport evidence; human viewing/listening and the operator checklist remain required. Local regression commands remain in README.
