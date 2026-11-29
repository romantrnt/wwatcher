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
| Rutube | Embedded playback and shared pause/seek passed once; a repeat timed out. |
| YouTube and VK Video | Official player integrations included. Stable two-viewer playback is not verified yet. Embed permissions still apply. |

The room server shares playback state and chat, and coordinates voice connections. Video comes from its source, except for the bounded public Drive relay. Voice is peer to peer; some networks require a TURN server. [Source tests](tests/SOURCES-RESULTS.md) · [Release status](RELEASE.md)

## apps and acceptance

These captures show actual local candidate runs. The published release is listed separately below.

| Android 35 emulator | Real Linux AppImage |
| --- | --- |
| <img src="docs/assets/platforms/android-settings.png" alt="Native Android settings in the emulator" width="250"> | <img src="docs/assets/platforms/linux-room.png" alt="AppImage room with 中文 selected" width="600"> |
| Native toolbar and Material BottomSheet. The remote web page behind it is still the published baseline. | CC0 MP4 playback and 中文 inside the actual AppImage. |

<img src="docs/assets/platforms/windows-wine-setup.png" alt="Portable Windows EXE settings running under Wine" width="760">

*Windows EXE under Wine 11.19. This does not verify physical Windows.*

| Environment | Confirmed locally | Still unverified |
| --- | --- | --- |
| Web candidate f3d5c9a | Two Chromium clients: video, queue, late join, pause/seek, WS reconnect; bidirectional RTP and mixer. | Different external networks, VPN and TURN relay. |
| Android | Same release signer and ID, Android 35 AVD upgrade, native toolbar and BottomSheet. | Merged frontend, daily room flow and languages in AVD; physical phone. |
| Linux AppImage | Launch and connection, video, RU/EN/中文 retained after reload and normal close/restart. | Full acceptance of the latest native UX changes. |
| Windows EXE | Actual portable EXE under Wine: setup, URL validation, navigation, URL persistence, Node isolation. | Languages and complete room flow; physical Windows. |

The room currently uses a shared renderer inside WebView/Electron with platform layouts. Android’s native toolbar, BottomSheet, system permissions and installer are checked separately from HTML room controls. Fully native menus and complete feature parity across platforms are not yet claimed.

External samples from YouTube, Rutube, public Drive, MP4, WebM and HLS passed separate two-client tests on the local candidate. This does not guarantee every video: provider, access and embedding restrictions apply. VK remains unverified.

## downloads

| Platform | Installer |
| --- | --- |
| Android 8+ | [Signed release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Portable EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). Linux was launch-tested. Android installation and upgrade were checked in an Android 35 emulator; Windows launch was checked under Wine. Physical Android and Windows devices, external-network voice, VPN and TURN relay have not been verified. Windows EXE is unsigned. The published room interface supports Russian and English. The development candidate adds 中文; its platform acceptance is still in progress. Native setup/settings localization is tracked separately. The first upgrade from 0.1.0 is manual; subsequent releases can be checked inside the app and are verified before installation.

Android launcher: **wwatcher 🍿**. Package ID: `io.github.romantrnt.wwatcher`.
