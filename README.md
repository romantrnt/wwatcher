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
| Rutube | Embedded playback and shared pause/seek passed once; a repeat timed out. |
| YouTube and VK Video | Official player integrations included. Stable two-viewer playback is not verified yet. Embed permissions still apply. |

The room server shares playback state and chat, and coordinates voice connections. Video comes from its source, except for the bounded public Drive relay. Voice is peer to peer; some networks require a TURN server. [Source tests](tests/SOURCES-RESULTS.md) · [Release status](RELEASE.md)

## downloads

| Platform | Installer |
| --- | --- |
| Android 8+ | [Signed release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Portable EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). Linux was launch-tested. Android installation and upgrade were checked in an Android 35 emulator; Windows launch was checked under Wine. Physical Android and Windows devices, external-network voice, VPN and TURN relay have not been verified. Windows EXE is unsigned. The room interface supports Russian and English. The first upgrade from 0.1.0 is manual; subsequent releases can be checked inside the app and are verified before installation.

Android launcher: **wwatcher 🍿**. Package ID: `io.github.romantrnt.wwatcher`.
