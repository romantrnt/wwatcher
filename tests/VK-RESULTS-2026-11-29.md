# VK control comparison, 2026-11-29

Clean Chromium on this machine, ordinary TLS, no account cookies, proxy or access bypass. This is one network/environment, not a universal provider verdict.

Samples:

- `-233135040_456239150` and `-139800725_456239872` are publicly linked by the [official VK release](https://vk.company.ru/ru/press/releases/12491/).
- `-22822305_456241864` is a historical embed control, whose current public availability is not independently established.

For each sample the real room UI submitted its normal video URL. The canonical official `https://vkvideo.ru/video_ext.php?oid=...&id=...&js_api=1` returned HTTP 200 but rendered **«Видео недоступно»** in the iframe. No `inited` message reached the room. With no player handshake, wwatcher's readiness timer expired. Required JS requests were no longer pending at the 40-second observation. A stats endpoint returned 403, which alone does not establish the cause of video denial.

The same canonical embeds were then placed in a minimal iframe outside the app adapter. They rendered the same provider denial. For the first sample a further minimal control loaded the official SDK and called `VK.VideoPlayer(iframe)` immediately after iframe insertion (rather than waiting for iframe load). It also rendered the same denial and delivered no handshake. The room's onload timing therefore is not established as the cause. No access-bypassing workaround or unproven adapter fix was added.

Top-level navigation to each official embed returned 200 and self-directed `inited`/quality/time messages but an empty visible document with no video element or decoded frames. These events **do not demonstrate playback**. The public watch links also redirected the web retrieval tool to VK login; no login/access bypass was attempted. We cannot determine whether the iframe denial is due to geography, third-party embedding, anonymous access, rights or another provider policy. We can establish that the same denial occurs without wwatcher's adapter in this environment.

Reproduce:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/vk-diagnostic.mjs
# Limit to a particular control when needed:
VK_SAMPLES=-233135040_456239150 VK_MODES=official-iframe,official-sdk \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/vk-diagnostic.mjs
```

Modes are top-level official embed, minimal official iframe, minimal immediate official SDK, and real wwatcher room. Each gets 40 seconds. Output includes sanitized resource paths, provider text, readiness, API event names and video-frame counters; local ephemeral room IDs can appear in raw diagnostic output, so use the sanitized evidence JSON for sharing. Do not call an initialized SDK or HTTP 200 a playback pass.

Durable summary: `tests/evidence/vk-comparison-2026-11-29.json`. VK playback remains NOT VERIFIED. External HTTPS/Android/Windows/VPN/TURN run remains blocked as documented in HTTPS-ACCEPTANCE.md.
