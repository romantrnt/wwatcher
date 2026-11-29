import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Wwatcher.Native 1.0
ApplicationWindow {
 id: root
 visible: true
 width: 1100; height: 760
 minimumWidth: 800; minimumHeight: 600
 title: "wwatcher · Qt native preview"
 property var state: Client.snapshot
 ColumnLayout {
  anchors.fill: parent; anchors.margins: 16
  Label { text: "wwatcher · native Qt integration preview"; font.pixelSize: 24 }
  RowLayout {
   TextField { id: address; Layout.fillWidth: true; text: Client.serverUrl; placeholderText: "HTTPS server" }
   Button { text: "Connect"; onClicked: Client.connectServer(address.text) }
  }
  Label { text: Client.connectionError; visible: text.length > 0; color: "#a33" }
  RowLayout {
   Button { text: "Create room"; enabled: root.state.route === "home"; onClicked: Client.command("create", {title: "Qt native room", visibility: "private"}) }
   Button { text: "Play / pause"; enabled: root.state.route === "room"; onClicked: Client.command("playPause", {}) }
   TextField { id: source; Layout.fillWidth: true; placeholderText: "Video link" }
   Button { text: "Add video"; enabled: root.state.route === "room"; onClicked: Client.command("source", {url: source.text}) }
   Button { text: "Microphone"; enabled: root.state.route === "room"; onClicked: Client.command("voiceToggle", {}) }
  }
  EngineView { Layout.fillWidth: true; Layout.fillHeight: true }
  RowLayout {
   TextField { id: message; Layout.fillWidth: true; placeholderText: "Message" }
   Button { text: "Send"; enabled: root.state.route === "room"; onClicked: { Client.command("chat", {text: message.text}); message.clear() } }
  }
 }
 Dialog { id: microphone; title: "Allow microphone for this room?"; modal: true; standardButtons: Dialog.Yes | Dialog.No; onAccepted: Client.answerMicrophone(true); onRejected: Client.answerMicrophone(false) }
 Dialog { id: external; title: "Open in browser?"; modal: true; standardButtons: Dialog.Yes | Dialog.No; onAccepted: Client.answerExternal(true); onRejected: Client.answerExternal(false) }
 Connections { target: Client; function onMicrophoneRequested(origin) { microphone.open() } function onExternalRequested(url) { external.open() } }
}
