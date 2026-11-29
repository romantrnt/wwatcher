wwatcher uses Qt dynamically under its applicable open-source licenses (including LGPL v3). The bundled Qt libraries are unmodified; their notices accompany the runtime. Qt source and build instructions: https://code.qt.io/ and https://doc.qt.io/qt-6/build-sources.html. Windows candidate uses Qt 6.8.3; the local Linux candidate uses the coherent Qt 6.12.1 distribution. Users can replace the dynamic libraries. An AppImage can be extracted with --appimage-extract for this purpose.

Windows uses Microsoft Edge WebView2, distributed through Microsoft's signed bootstrapper and its own runtime license: https://developer.microsoft.com/microsoft-edge/webview2/. No Electron runtime is used by the Qt application.

Onest and the Wwatcher CJK subset of Noto Sans CJK use SIL OFL 1.1. Their license notices are bundled. The CJK subset was generated from the existing local Noto Sans CJK font; the modified family is named Wwatcher CJK.
