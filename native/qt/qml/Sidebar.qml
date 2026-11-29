import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Wwatcher.Native 1.0

Rectangle {
    id: side
    required property var app
    readonly property bool compactHeight:height<560
    color: app.panel
    implicitWidth: app.width < 1100 ? 184 : 208
    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 12
        spacing:side.compactHeight?8:20
        ColumnLayout {
            visible: app.inRoom
            spacing:side.compactHeight?6:10
            Layout.topMargin:side.compactHeight?2:10
            Layout.leftMargin: 8
            Layout.rightMargin: 8
            Label { text: app.room.title || app.tr("Комната без названия"); textFormat: Text.PlainText; font.pixelSize: 15; font.weight: Font.DemiBold; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; Layout.fillWidth: true }
            RowLayout {
                spacing: 7
                Rectangle { Layout.preferredWidth: 6; Layout.preferredHeight: 6; radius: 3; color: app.connected ? "#28ae84" : app.dim }
                Label { text: app.connected ? app.tr(app.room.isHost ? "Ты ведущий" : "В комнате") : app.tr("Подключение…"); color: app.dim; font.pixelSize: 11 }
            }
            AppButton { text: app.tr("Пригласить"); symbol: "share"; compact: true; onClicked: app.copyInvite() }
        }
        ColumnLayout {
            Layout.fillWidth: true
            spacing: 4
            Repeater {
                model: app.inRoom ? [{key:"watch",label:"Просмотр",icon:"play"},{key:"queue",label:"Очередь",icon:"queue"},{key:"people",label:"Участники",icon:"people"},{key:"preferences",label:"Настройки комнаты",icon:"settings"}] : [{key:"rooms",label:"Комнаты",icon:"people"},{key:"create",label:"Новая комната",icon:"plus"},{key:"join",label:"Войти по приглашению",icon:"share"}]
                delegate: ItemDelegate {
                    id: navItem
                    required property var modelData
                    Layout.fillWidth: true
                    implicitHeight:side.compactHeight?34:42
                    text: app.tr(modelData.label)
                    icon.source: "qrc:/wwatcher/assets/icons/" + modelData.icon + ".svg"
                    icon.width: 17; icon.height: 17; icon.color: app.page === modelData.key ? app.ink : app.dim
                    highlighted: app.page === modelData.key
                    palette.highlightedText:app.ink
                    palette.text:app.dim
                    font.pixelSize: 12
                    background: Rectangle { radius: 8; color: navItem.highlighted ? app.selection : navItem.hovered ? app.hover : "transparent" }
                    onClicked: app.navigate(modelData.key)
                }
            }
        }
        Item { Layout.fillHeight: true }
        ColumnLayout {
            visible: app.inRoom
            Layout.fillWidth: true
            spacing:side.compactHeight?6:12
            Label { text: app.prefs.nickname || app.tr("Ты"); textFormat: Text.PlainText; color: app.dim; elide: Text.ElideRight; Layout.fillWidth: true; font.pixelSize: 12 }
            AppButton { compact:side.compactHeight;text: app.tr(app.voice.enabled ? "Микрофон вкл" : "Микрофон выкл"); symbol: app.voice.enabled ? "mic" : "mic_off"; enabled: app.connected; onClicked: app.send("voiceToggle", {}) }
            Label {
                id:voiceStatus;maximumLineCount:2;elide:Text.ElideRight;text:app.voiceMessage();visible:text.length>0;wrapMode:Text.Wrap;color:app.dim;Layout.fillWidth:true;font.pixelSize:11
                HoverHandler { id:voiceHover }
                ToolTip.visible:voiceHover.hovered&&voiceStatus.truncated
                ToolTip.text:voiceStatus.text
                ToolTip.delay:500
            }
        }
        ColumnLayout {
            Layout.fillWidth: true
            spacing: 4
            AppButton { compact:side.compactHeight;visible: app.inRoom; text: app.tr("Выйти из комнаты"); symbol: "back"; Layout.fillWidth: true; onClicked: app.leaveDialog.open() }
            ToolButton {
                Layout.fillWidth:true;implicitHeight:28
                text:String(Client.serverUrl).replace(/^(https?:\/\/[^/]+).*$/,'$1')
                Accessible.name:app.tr("Адрес сервера")+": "+text
                contentItem:Label{text:parent.text;color:app.dim;font.pixelSize:10;elide:Text.ElideMiddle;verticalAlignment:Text.AlignVCenter}
                ToolTip.visible:hovered;ToolTip.text:text;ToolTip.delay:500
                onClicked:app.settingsDialog.open()
            }
            AppButton { compact:side.compactHeight;text: app.tr("Настройки");hint:app.tr("Настройки приложения"); symbol: "settings"; Layout.fillWidth: true; onClicked: app.settingsDialog.open() }
        }
    }
    Rectangle { anchors.right: parent.right; width: 1; height: parent.height; color: app.rule }
}
