<div align="center">

**English** · [Русский](README.ru.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/lockup-dark.png">
  <img src="docs/assets/brand/lockup-light.png" alt="wwatcher" width="640">
</picture>

**A room and a link. Watch together.**

[Downloads](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1) · [Deploy](DEPLOY.md) · [Build](NATIVE.md) · [Test results](tests/SOURCES-RESULTS.md)

<img src="docs/assets/platforms/web-room.png" alt="wwatcher room in the browser: one video, shared controls and chat" width="960">

<sub>Actual local development candidate f3d5c9a, playing the CC0 flower video. The downloads below are the earlier published release.</sub>

</div>

## start here

1. Open the [public wwatcher instance](https://170.168.16.240/) in a browser, or install a client below and choose **Open wwatcher**. For a self-hosted room, both people use the same HTTPS server address.
2. Create a room, choose a source and paste the video link. Open **Invite** and copy the room address.
3. Your friend opens that invitation in a browser, or enters it under **Custom server or invitation** in the app. Check pause and seek after joining. If autoplay is blocked, press the local play button.
4. Enable your microphone and grant permission to talk. A microphone is optional for watching. Each participant’s voice volume and mute are local to you.

Play, pause and seek are shared; video and voice volume are local controls.

For a first run on your computer:

```sh
npm ci
npm start
```

Open `http://127.0.0.1:8787`. For an invite that works over the internet, set up the [HTTPS backend](DEPLOY.md). The published 0.2.0 clients default to the [public instance](https://170.168.16.240/); you can change the HTTPS server address in settings. No wwatcher account is needed. Anyone with the room invitation can join; the host can restrict shared playback controls.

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
| Rutube | Embedded playback and shared pause/seek passed once; a repeat timed out. |
| YouTube and VK Video | Official player integrations included. Stable two-viewer playback is not verified yet. Embed permissions still apply. |

The room server shares playback state and chat, and coordinates voice connections. Video comes from its source, except for the bounded public Drive relay. Voice is peer to peer; some networks require a TURN server. [Source tests](tests/SOURCES-RESULTS.md) · [Release status](RELEASE.md)

## apps and acceptance

The desktop design shown below was rejected in manual review and is being redesigned; it is not accepted for final release. Android acceptance continues separately.

The new apps use separate room interfaces around the existing media engine: Android Material screens with native sheets and composer; a local desktop workspace with queue, video and chat lanes. The web keeps its own interface. All clients connect to the same room server.

| Actual Linux AppImage 0.2.7 | Windows EXE 0.2.7 under Wine |
| --- | --- |
| <img src="native/acceptance/screenshots/linux-room-027-1280.png" alt="Actual AppImage: queue, video and chat in a desktop workspace" width="580"> | <img src="native/acceptance/screenshots/windows-room-027-wine-zh.png" alt="Actual Windows EXE under Wine with Chinese settings and video" width="580"> |

<img src="native/acceptance/screenshots/android-native-home-027.png" alt="Actual Android Material home on the disposable Android35 emulator" width="250">

*These are local QA builds, not the published downloads below. Linux and Wine captures show the real app window and decoded video. Android0.2.7 upgraded in place with the existing signer and retained settings; its native home and empty-room entry ran, but a small-screen navigation defect remains open. Android video/voice acceptance is in progress. Wine is not physical Windows.*

| Environment | Confirmed | Remaining acceptance |
| --- | --- | --- |
| Web | Earlier two-client video, queue, late join, reconnect and measured two-way RTP/mixer; exact-source reports linked below. | Final integrated public deployment, external networks, VPN/TURN relay. |
| Android35 emulator | Signed code7→9 update without data removal, same signer/ID, normal HTTPS QA entry and Material room creation. | Small-screen navigation fix, daily room flow, video/voice, IME/Back/rotation/locales; physical phone. |
| Linux AppImage0.2.7 | Actual package: create/chat/MP4 decode/pause/seek, 1280/800 layout. Earlier exact-source inspector/media continuity, acknowledged access save and fast mixer/RTP passed separately. | Final package after remaining Android fixes; physical microphone and external networks. |
| Windows EXE0.2.7 | Actual portable EXE under Wine: create/chat/MP4/pause/seek; RU/EN/中文 and host authority retained after normal restart. | Physical Windows, real microphone and external networks. The EXE has no Authenticode signature. |

[Qualified package evidence and hashes](native/acceptance/room-packages-027-2026-11-29.md) · [Inspector/video acceptance](tests/NATIVE-INSPECTOR-6CE-2026-11-29.md) · [Chat acknowledgement](tests/NATIVE-CHAT-6A93018-2026-11-29.md)

YouTube, Rutube, public Drive, MP4, WebM and HLS samples passed separate local tests; this does not guarantee every video. Provider access and embedding restrictions apply. VK support is not accepted: the official embed denied tested clips, and a top-level DOM pilot had unstable pause/seek. No unsupported native provider bridge is enabled. External relay acceptance is described in [HTTPS acceptance](tests/HTTPS-ACCEPTANCE.md).

## downloads

| Platform | Installer |
| --- | --- |
| Android 8+ | [Signed release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Portable EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). Linux was launch-tested. Android installation and upgrade were checked in an Android 35 emulator; Windows launch was checked under Wine. Physical Android and Windows devices, external-network voice, VPN and TURN relay have not been verified. Windows EXE is unsigned. The published room interface supports Russian and English. The development candidate adds 中文; its platform acceptance is still in progress. Native setup/settings localization is tracked separately. The first upgrade from 0.1.0 is manual; subsequent releases can be checked inside the app and are verified before installation.

Android launcher: **wwatcher 🍿**. Package ID: `io.github.romantrnt.wwatcher`.
