# wwatcher 0.3.0-rc.1

Native Qt Quick desktop on Linux and Windows; Android Material room screens; separate web interface. Electron is not included in these desktop packages.

- Qt: in-window settings, System/Light/Dark themes, persistent English/Russian/中文, fish animation, compact Now/Queue, native Leave and shortcuts dialogs. Linux's microphone permission bug is fixed; a browser peer received real laptop-microphone audio. Windows per-user installation, profile preservation, H.264 playback and Leave/Escape passed in Windows CI.
- Android: signed code16, unchanged package/signing identity, upgraded in place; native room navigation, video/chat mini-player and participant/master mixer. Physical phone acceptance remains open.
- Signed update manifest covers the exact APK, AppImage and Windows installer. Windows app has no Authenticode publisher certificate.

VK is included as potentially unstable, with a UI warning. Official embeds failed on the tested VPN exit while top-level playback worked; synchronized VK playback is not guaranteed. Other source samples passed earlier separate tests; new native Rutube-after-ads, physical Windows audio and external-network/TURN acceptance remain incomplete.

**Deployment status:** the public HTTPS service is reachable but still serves the earlier frontend without the native adapter. SSH closes before authentication. These packages require the matching server/frontend; the coordinated production deployment is pending access through the VPS provider console. This RC is not a claim that the whole public production service has been upgraded.

See [NATIVE.md](NATIVE.md) for exact files/hashes and [README](README.md) for first viewing steps.
