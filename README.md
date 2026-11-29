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

The current 0.3.0-rc.1 candidate has three separate interfaces: web, Android Material screens, and native Qt Quick on Linux/Windows. Qt uses a browser engine only for the video stage and room controller. Electron is historical and is not the new desktop release.

| Linux Qt AppImage | Windows Qt, installed in Windows CI |
| --- | --- |
| <img src="docs/assets/platforms/current/linux-qt-room.png" alt="Actual Linux Qt AppImage with native controls and an active microphone" width="580"> | <img src="docs/assets/platforms/current/windows-qt-room.png" alt="Installed native Qt Windows app after returning from Leave with Escape" width="580"> |

<img src="docs/assets/platforms/current/android-rooms.png" alt="Android35 emulator: native Rooms screen in signed code16" width="250"> <img src="docs/assets/platforms/current/android-watch.png" alt="Android native Watch and four room destinations" width="250">

These are real candidate captures, not the published 0.2.0 downloads. Linux microphone permission and audio transmission to an independent browser peer passed with the laptop's real audio input. Windows CI installed the per-user EXE, retained its profile, decoded video, and returned from Leave with Escape without replacing the player. Android upgraded code15→16 without uninstalling and retained English/light preferences; its participant mute/volume and master volume compose correctly. Physical phones, physical Windows microphones and voice across external networks remain unverified.

The apps keep the player and chat state when visiting settings. Qt provides System/Light/Dark themes, persistent RU/EN/中文, native microphone confirmation and signed update verification. [Build and current candidate details](NATIVE.md) · [Windows candidate artifacts](https://github.com/romantrnt/wwatcher/actions/runs/46268237412)

YouTube, Rutube, public Drive, MP4, WebM and HLS samples passed separate local tests. This does not guarantee every video or establish final native acceptance for every provider. VK is included with an explicit instability warning: official iframe playback failed on the tested VPN-routed connection while top-level playback worked. A direct Russian-connection comparison is unavailable; the VPN hypothesis is unverified. No unstable DOM controller is enabled. Public deployment and external-network/TURN acceptance are also pending.

## downloads

The links below are the earlier published **0.2.0-rc.1**. Its desktop clients use Electron; they do not contain the Qt interface shown above. The new candidate is not yet a full production release.

| Platform | Installer |
| --- | --- |
| Android 8+ | [Signed release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Portable EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). Linux was launch-tested. Android installation and upgrade were checked in an Android 35 emulator; Windows launch was checked under Wine. Physical Android and Windows devices, external-network voice, VPN and TURN relay have not been verified. Windows EXE is unsigned. The published room interface supports Russian and English. The development candidate adds 中文; its platform acceptance is still in progress. Native setup/settings localization is tracked separately. The first upgrade from 0.1.0 is manual; subsequent releases can be checked inside the app and are verified before installation.

Android launcher: **wwatcher 🍿**. Package ID: `io.github.romantrnt.wwatcher`.
