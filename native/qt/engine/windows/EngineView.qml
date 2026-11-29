import QtQuick
import Wwatcher.Native 1.0
Item {
 id:host
 property bool covered:false
 NativeWebView {
  anchors.fill:parent
  client:Client
  visible:!host.covered
 }
}
