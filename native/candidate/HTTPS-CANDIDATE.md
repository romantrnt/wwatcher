# Isolated HTTPS candidate handoff

Status 2026-11-29: **not deployed; no candidate endpoint is verified**.

## Actual infrastructure checks

- Existing production `https://170.168.16.240/api/health` returned HTTP 200 with normal certificate validation. This GET does not create a room.
- The saved deployment identity file remains owner-only. SSH to `root@170.168.16.240:22` establishes TCP, then closes at `kex_exchange_identification` before authentication. No matching alternate wwatcher SSH profile was found locally. No remote command executed; therefore server configuration, process bindings, certificate paths and TURN settings could not be inspected.
- TCP connect to 3478 and 5349 succeeded; UDP 3478 gave no STUN binding response from this client. These observations do not identify a working TURN service, prove authentication or demonstrate relaying. No TURN allocation or production room was created.
- No production process, Caddy configuration, certificate, room data, firewall, DNS, SSH identity or deployed files were changed. No infrastructure was purchased.

The immediate blocker is a working authorized administration path (correct reachable SSH endpoint/port or an existing equivalent management channel). After that, the coordinator needs to confirm unused candidate ports and the existing read-only certificate-chain/key paths, plus the reviewed integration/frontend SHAs. The functional candidate tip currently supplied is `9168b2ae2ceebf932e956ed13fa89e33de6706c5`; the separate UI SHA remains pending.

## Prepared method, without changing production

Use a **new private candidate directory** and separate checkout/build of the reviewed integrated source; do not reuse the production checkout or room volume. Record its full Git SHA and frontend build fingerprints before exposure. Build the reviewed UI using that source's package scripts; keep all credentials outside the checkout. Create an owner-only state directory. Start its backend on a separately confirmed unused loopback port, for example the proposed 18787:

```sh
umask 077
mkdir -m 700 "$CANDIDATE_ROOT/state"
cd "$CANDIDATE_ROOT/source"
HOST=127.0.0.1 PORT=18787 \
WWATCHER_STATE_FILE="$CANDIDATE_ROOT/state/rooms.json" \
node server/index.mjs
```

Run `scripts/native-candidate-https.mjs` as a separate process/service on a separately confirmed unused non-production TLS port. It reads an already valid certificate and private key in place, never changes them, and forwards decrypted HTTP/1.1 bytes only to the candidate loopback port. Host, Origin, request paths and WSS upgrades are preserved. It refuses privileged production ports and backend port 8787. It has no request/URL logging and does not launch or modify the backend.

```sh
WWATCHER_CANDIDATE_SERVER_NAME=170.168.16.240 \
WWATCHER_CANDIDATE_TLS_CERT="$CANDIDATE_CERT_CHAIN_FILE" \
WWATCHER_CANDIDATE_TLS_KEY="$CANDIDATE_EXISTING_PRIVATE_KEY_FILE" \
WWATCHER_CANDIDATE_BACKEND_PORT=18787 \
WWATCHER_CANDIDATE_TLS_PORT=8443 \
WWATCHER_CANDIDATE_BIND=0.0.0.0 \
node scripts/native-candidate-https.mjs
```

The proposed origin would be `https://170.168.16.240:8443/` **only after successful actual deployment and external verification**. It is not a live endpoint announced by this handoff. A certificate must cover the actual hostname/IP, be current, and chain to the ordinary client trust store. Private keys stay owner-only and on the server. The sidecar validates name/expiry/key permissions; external clients must additionally validate the chain normally. SIGHUP reloads credentials read-only and retains the existing TLS context if reloading fails. No TLS bypass, Caddy reload, certificate issuance, firewall or DNS change is performed by the script. If 8443 is unavailable, infrastructure ownership must supply another isolated endpoint; do not repurpose 443.

Implementation uses the documented [Node TLS server API](https://nodejs.org/docs/latest-v22.x/api/tls.html#tlscreateserveroptions-secureconnectionlistener). The local test uses a throwaway test CA explicitly trusted only by that test client. It is not an Android/public trust workaround.

## Acceptance when access is restored

1. Verify production health before/after without creating production rooms. Check the separate backend's PID, loopback binding, source SHA and private state path.
2. From the actual test network, verify the candidate HTTPS chain with ordinary curl/browser/native defaults, then health and a new **candidate-only** room/WSS session. Keep private invites out of public logs. Do not mark the endpoint ready from a TCP connect alone.
3. Pass the verified origin, full integration SHA, frontend SHA and asset hashes to functional task `6b0b2e6b-2888-83ea-a467-7f619633b0dc`. Its `tests/https-client-acceptance.mjs` and `tests/HTTPS-ACCEPTANCE.md` at the functional tip provide the actual CDP/RTP run. `TARGET_URL`, `CDP_ENDPOINT`, `INTEGRATION_SHA`, `FRONTEND_SHA`, device and network labels must describe the real candidate/client.
4. Inspect existing TURN configuration locally on the server without printing credentials. Reuse an authenticated existing TURN only if its owner confirms URL/transports, access policy and temporary-credential mechanism. Supply the shared server secret privately to the isolated backend; never put it in Git, public output or frontend source.
5. Run both clients with awaited inbound/outbound RTP deltas on the same peer. `REQUIRE_RELAY=1` must fail unless an **active selected** ICE pair includes relay. Open ports, a configured TURN URL or a gathered unused relay candidate are not relay evidence. No TURN credential/SDP/IP data belongs in public reports.
6. Label Android emulator and Wine separately from physical Android/Windows, and document actual independent networks/VPN. Existing local tests do not close those cases.

Local regression: install locked root dependencies without lifecycle scripts if needed, then `node --test native/candidate/https.test.mjs`. It checks real room creation through verified local TLS, WSS welcome, separate control-instance state, rejection without the test CA, wrong certificate name, unsafe backend/privileged port/key permissions, and preservation of TLS service after a failed credential reload.
