[English](README.md) | [Русский](README.ru.md) | [**简体中文**](README.zh-CN.md)

[![Native: v0.3.0-rc.1](https://img.shields.io/badge/Native-v0.3.0--rc.1-99592B?style=flat-square&logo=github&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) [![Android: APK](https://img.shields.io/badge/Android-APK-337149?style=flat-square&logo=android&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-android-release.apk) [![Linux: AppImage](https://img.shields.io/badge/Linux-AppImage-59468A?style=flat-square&logo=linux&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-linux-x86_64.AppImage) [![Windows: Installer](https://img.shields.io/badge/Windows-Installer-2F65A8?style=flat-square)](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-win-x64.exe) [![Build checks](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml)

<img align="right" width="96" height="96" src="docs/readme/mascot.png" alt="">

# wwatcher

**在同一房间按下播放，所有人保持相同进度。** 在浏览器创建房间并分享链接。播放、聊天和可选语音都在房间内进行。

[**在浏览器打开**](https://170.168.16.240/) · [Android、Linux 和 Windows RC](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) · [部署](DEPLOY.md) · [原生构建](NATIVE.md)

<img src="docs/assets/showcase/cover.webp" width="1280" alt="浏览器房间和 Android 原生客户端">

## 加入房间

1. [打开 Wwatcher](https://170.168.16.240/) 并创建房间。
2. 添加视频，在 **Invite（邀请）** 中复制房间链接。朋友无需账号或安装应用即可在浏览器打开。
3. 双方加入后检查暂停和跳转。如果自动播放被阻止，在自己的设备上按播放以追上房间进度。

**共享：** 播放位置和聊天。**个人：** 音量、麦克风和静音。语音可选。[原生客户端](#下载) 也能打开同一个邀请。自建房间的两台设备应使用同一个 HTTPS 服务器。

## 支持的来源

下表描述已发布的基线；后续本地验收工作不等于发布了新版本。

| 来源 | 当前状态 |
| --- | --- |
| MP4、WebM、HLS | 直接链接。MP4 和 HLS 通过双浏览器测试。 |
| Google Drive | 最大 64 MiB 的公开可播放文件；双浏览器播放及跳转已通过。不支持私有文件和下载警告页面。 |
| Rutube | 嵌入播放及同步暂停、跳转通过一次，复测超时。 |
| YouTube 和 VK Video | 包含官方播放器集成，稳定的双人播放尚未验证，仍受嵌入权限限制。 |

房间服务器传递播放状态和聊天，并协调语音连接。视频来自原站，只有受限的公开 Drive 转发例外。语音采用点对点连接，某些网络需要 TURN 服务器。[来源测试](tests/SOURCES-RESULTS.md) · [发布状态](RELEASE.md)

## 下载

[0.3.0-rc.1](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) 包含下方新的 Qt/Android 客户端。对应的前端和后端已部署在[公开 HTTPS 实例](https://170.168.16.240/)，记录的应用 SHA 为 `fb4024c2f091b34be0b8ac71a639967797e828f9`。这些包仍是候选版本；实体设备与跨网络验收的限制见[应用与验收](#应用与验收)。

| 平台 | 安装包 |
| --- | --- |
| Android 8+ | [发行签名 APK](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-android-release.apk) |
| Linux x86-64 | [原生 Qt AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-linux-x86_64.AppImage) |
| Windows x64 | [原生 Qt 安装器](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-win-x64.exe) |
| 网页 / 自建服务器 | [对应源码和已构建前端](https://github.com/romantrnt/wwatcher/archive/refs/tags/v0.3.0-rc.1.tar.gz) · [部署](DEPLOY.md) |

[SHA256 校验和](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/SHA256SUMS) · [签名更新清单](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/update-manifest.txt)。安装前会校验更新签名与文件哈希，替换及重启需要确认。Android 保留包名 `io.github.romantrnt.wwatcher` 和现有发行证书。Windows EXE 没有 Authenticode 发布者证书。旧 Electron 包仍在 [0.2.0-rc.1](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1)，不包含新的 Qt 界面。

## 设置与音频

语音需要开启麦克风，并授予浏览器或应用权限。个人音量与参与者静音不改变其他人的混音。原生客户端在 **Custom server or invitation（自定义服务器或邀请）** 中接受链接。

从源码在本地启动网页应用需要 **Node.js 22+** 和 npm：

```sh
npm ci
npm start
```

打开 `http://127.0.0.1:8787`。需要可经互联网访问的邀请时，配置 [HTTPS 后端](DEPLOY.md)。原生客户端默认连接[公开实例](https://170.168.16.240/)，可在设置修改 HTTPS 地址。无需 wwatcher 账号。持有邀请的人可以加入，主持人可限制共享播放控制。

<details>
<summary><strong>手机上的界面</strong></summary>

<p align="center"><img src="docs/assets/phone.webp" alt="窄屏手机上的同一个 wwatcher 房间" width="280"></p>

若浏览器阻止远程自动播放，点击本地播放提示。播放器会追上房间进度，不会让所有人重新播放。

</details>

## 应用与验收

0.3.0-rc.1 有三套独立界面：网页、Android Material 原生页面及 Linux/Windows 的 Qt Quick。Qt 只在视频区域和房间控制器使用浏览器引擎。Electron 属于历史实现，不是新的桌面版本。

| Linux Qt AppImage | Windows CI 安装的 Qt 应用 |
| --- | --- |
| <img src="docs/assets/platforms/current/linux-qt-room.png" alt="实际 Linux Qt AppImage：原生控件及已启用的麦克风" width="580"> | <img src="docs/assets/platforms/current/windows-qt-room.png" alt="安装后的 Windows Qt 应用，通过 Escape 从 Leave 返回" width="580"> |

<img src="docs/assets/platforms/current/android-rooms.png" alt="Android35 模拟器：签名 code16 的原生房间页面" width="250"> <img src="docs/assets/platforms/current/android-watch.png" alt="Android 原生观看页面和四个房间目的地" width="250">

这些截图来自 Qt/Android 候选版验收，旧 0.2.0 包使用不同界面。Linux 使用笔记本真实音频输入，通过原生麦克风权限及向独立浏览器端传输音频的测试。Windows CI 安装了用户级 EXE，保留用户资料，解码视频，并通过 Escape 从 Leave 返回而没有替换播放器。Android 在不卸载的情况下从 code15 升到 code16，保留英语及浅色偏好；参与者音量/静音与主音量正确叠加。实体手机、实体 Windows 麦克风和外部网络语音仍未验证。

进入设置时保留播放器和聊天状态。Qt 提供 System/Light/Dark 主题、持久化 RU/EN/中文、原生麦克风确认和签名更新验证。[构建与候选版详情](NATIVE.md) · [Windows 候选版工件](https://github.com/romantrnt/wwatcher/actions/runs/46268237412)

YouTube、Rutube、公开 Drive、MP4、WebM、HLS 样例分别通过本地测试。这不保证每个视频，也不代表各提供商均已完成原生验收。VK 带有明确的不稳定提示：测试中的 VPN 出口无法播放官方 iframe，但顶层页面可播放。没有直接俄罗斯连接的对照，VPN 原因尚未验证。未启用不稳定的 DOM 控制器。对应的公开前后端已经部署，外部网络/TURN 验收仍未完成。
