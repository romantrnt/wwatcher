[**English**](README.md) · [Русский](README.ru.md) · [简体中文](README.zh-CN.md)

<img align="right" width="96" height="96" src="docs/readme/mascot.png" alt="">

# wwatcher

[![Native: v0.3.0-rc.1](https://img.shields.io/badge/Native-v0.3.0--rc.1-99592B?style=flat-square&logo=github&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) [![Android: APK](https://img.shields.io/badge/Android-APK-337149?style=flat-square&logo=android&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-android-release.apk) [![Linux: AppImage](https://img.shields.io/badge/Linux-AppImage-59468A?style=flat-square&logo=linux&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-linux-x86_64.AppImage) [![Windows: Installer](https://img.shields.io/badge/Windows-Installer-2F65A8?style=flat-square)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-win-x64.exe) [![Build checks](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml)

**Press play in one room. Everyone stays at the same spot.** Create the room from a browser and send the link. Playback, chat and optional voice stay in the room.

[**Open in browser**](https://170.168.16.240/) · [Android, Linux and Windows RC](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1)

[Русский](README.ru.md) · [Deploy](DEPLOY.md) · [Native builds](NATIVE.md)

## Join a room

1. [Open Wwatcher](https://170.168.16.240/) and create a room.
2. Add a video, then copy the room link from **Invite**. Your friend can open it in a browser without an account or app.
3. Check pause and seek once you are both in. If autoplay is blocked, press play locally to catch up.

**Shared:** playback position and chat. **Personal:** volume, mic and mute. Voice is optional. [Native clients](#downloads) can open the same invitation.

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

[0.3.0-rc.1 release](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) contains the new Qt/Android clients below. The matching frontend/backend is available at [the public HTTPS instance](https://170.168.16.240/), running application SHA `fb4024c2f091b34be0b8ac71a639967797e828f9`. The packages remain a release candidate; physical-device and cross-network acceptance limits are listed under [Apps and acceptance](#apps-and-acceptance).

| Platform | Package |
| --- | --- |
| Android 8+ | [Release-signed APK](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-android-release.apk) |
| Linux x86-64 | [Native Qt AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-linux-x86_64.AppImage) |
| Windows x64 | [Native Qt installer](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-win-x64.exe) |
| Web / self-hosting | [Matching source and built frontend](https://github.com/romantrnt/wwatcher/archive/refs/tags/v0.3.0-rc.1.tar.gz) · [Deployment](DEPLOY.md) |

[SHA256 checksums](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/SHA256SUMS) · [Signed update manifest](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/update-manifest.txt). The apps verify update signatures and file hashes before installation; replacement/restart requires confirmation. Android retains package `io.github.romantrnt.wwatcher` and its existing release certificate. Windows EXE has no Authenticode publisher certificate. Older Electron packages remain under [0.2.0-rc.1](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1); they do not contain this Qt interface.

## Setup and audio

For voice, enable the microphone and grant browser or app permission. Your own volume and participant mute do not change another person's mix. A native client accepts links under **Custom server or invitation**. For a self-hosted room, use the same HTTPS server on both devices.

To run the web app locally, install **Node.js 22+** (with npm) and use a source checkout:

```sh
npm ci
npm start
```

Open `http://127.0.0.1:8787`. For an invite that works over the internet, set up the [HTTPS backend](DEPLOY.md). The native clients default to the [public instance](https://170.168.16.240/); you can change the HTTPS server address in settings. No wwatcher account is needed. Anyone with the room invitation can join; the host can restrict shared playback controls.

<details>
<summary><strong>On a phone</strong></summary>

<p align="center"><img src="docs/assets/phone.webp" alt="The same wwatcher room on a narrow phone screen" width="280"></p>

If the browser blocks remote autoplay, tap the local play prompt. You will catch up to the room instead of restarting the video for everyone.

</details>

## apps and acceptance

The current 0.3.0-rc.1 candidate has three separate interfaces: web, Android Material screens, and native Qt Quick on Linux/Windows. Qt uses a browser engine only for the video stage and room controller. Electron is historical and is not the new desktop release.

| Linux Qt AppImage | Windows Qt, installed in Windows CI |
| --- | --- |
| <img src="docs/assets/platforms/current/linux-qt-room.png" alt="Actual Linux Qt AppImage with native controls and an active microphone" width="580"> | <img src="docs/assets/platforms/current/windows-qt-room.png" alt="Installed native Qt Windows app after returning from Leave with Escape" width="580"> |

<img src="docs/assets/platforms/current/android-rooms.png" alt="Android35 emulator: native Rooms screen in signed code16" width="250"> <img src="docs/assets/platforms/current/android-watch.png" alt="Android native Watch and four room destinations" width="250">

These are captures from the Qt/Android candidate acceptance runs; older 0.2.0 packages use a different interface. Linux microphone permission and audio transmission to an independent browser peer passed with the laptop's real audio input. Windows CI installed the per-user EXE, retained its profile, decoded video, and returned from Leave with Escape without replacing the player. Android upgraded code15→16 without uninstalling and retained English/light preferences; its participant mute/volume and master volume compose correctly. Physical phones, physical Windows microphones and voice across external networks remain unverified.

The apps keep the player and chat state when visiting settings. Qt provides System/Light/Dark themes, persistent RU/EN/中文, native microphone confirmation and signed update verification. [Build and current candidate details](NATIVE.md) · [Windows candidate artifacts](https://github.com/romantrnt/wwatcher/actions/runs/46268237412)

YouTube, Rutube, public Drive, MP4, WebM and HLS samples passed separate local tests. This does not guarantee every video or establish final native acceptance for every provider. VK is included with an explicit instability warning: official iframe playback failed on the tested VPN-routed connection while top-level playback worked. A direct Russian-connection comparison is unavailable; the VPN hypothesis is unverified. No unstable DOM controller is enabled. The matching public frontend/backend is deployed; external-network/TURN acceptance remains incomplete.
