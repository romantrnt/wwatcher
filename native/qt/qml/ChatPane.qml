import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Rectangle {
    id: chat
    required property var app
    color: app.panel
    radius: 12
    property bool following: true
    property string latest: ""
    property bool unread: false
    function scrollNewMessages() {
        if (messages.dragging || messages.flicking) return
        if (following) Qt.callLater(function(){ messages.positionViewAtEnd() })
        else unread = true
    }
    function submit() {
        var raw = composer.text
        var text = raw.trim()
        if (!text || !app.connected) return
        app.send("chat", {text:text}, function(reply){ if(reply.ok && composer.text === raw) composer.clear() })
    }
    Connections { target: app; function onMessagesUpdated() { chat.scrollNewMessages() } }
    ColumnLayout {
        anchors.fill: parent; anchors.margins: 14; spacing: 12
        RowLayout {
            Label { text: app.tr("Чат"); font.weight: Font.DemiBold; Layout.fillWidth: true }
            Label { text: app.members.length; color: app.dim; font.pixelSize: 11 }
        }
        Rectangle { Layout.fillWidth: true; Layout.preferredHeight: 1; color: app.rule }
        ListView {
            id: messages
            Layout.fillWidth: true; Layout.fillHeight: true
            clip: true; spacing: 16
            model: app.messageModel
            ScrollBar.vertical: ScrollBar {}
            onMovementEnded: { chat.following=atYEnd; if(atYEnd)chat.unread=false }
            onVisibleChanged: if(visible && chat.following)Qt.callLater(function(){messages.positionViewAtEnd()})
            delegate: ColumnLayout {
                required property string author
                required property string body
                required property bool isSelf
                width: messages.width-10
                spacing: 4
                Label { text: isSelf ? app.tr("Ты") : author || app.tr("Гость"); color: app.dim; font.pixelSize: 11; textFormat: Text.PlainText }
                Label { text: body; textFormat: Text.PlainText; wrapMode: Text.Wrap; Layout.fillWidth: true }
            }
            Label { visible: messages.count === 0; anchors.centerIn: parent; text: app.tr("Сообщений пока нет"); color: app.dim; font.pixelSize: 12 }
        }
        AppButton { visible: chat.unread; text: app.tr("Новые сообщения"); Layout.alignment: Qt.AlignHCenter; onClicked: { chat.following=true;chat.unread=false;messages.positionViewAtEnd() } }
        RowLayout {
            Layout.fillWidth: true
            spacing: 8
            ScrollView {
                background:null
                Layout.fillWidth: true
                Layout.preferredHeight: Math.max(54,Math.min(104,composer.implicitHeight))
                TextArea {
                    id: composer
                    objectName: "chatComposer"
                    wrapMode: TextEdit.Wrap
                    textFormat: TextEdit.PlainText
                    placeholderText: app.tr("Сообщение")
                    selectByMouse: true
                    padding:10
                    background:Rectangle { radius:8;color:app.palette.base;border.color:composer.activeFocus?app.ink:app.rule;border.width:composer.activeFocus?2:1 }
                    enabled: app.connected
                    onTextChanged: if(text.length>500)text=text.slice(0,500)
                    Keys.onReturnPressed: function(event) { if(event.modifiers & Qt.ShiftModifier){event.accepted=false;return} chat.submit();event.accepted=true }
                }
            }
            AppButton { symbol: "send"; hint: app.tr("Отправить"); primary: true; enabled: app.connected && composer.text.trim().length>0; Layout.alignment: Qt.AlignBottom; onClicked: chat.submit() }
        }
    }
}
