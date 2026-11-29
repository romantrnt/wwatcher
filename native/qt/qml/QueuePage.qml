import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ColumnLayout {
    id: queuePage
    required property var app
    spacing: 16
    function focusSource() { sourceField.forceActiveFocus() }
    RowLayout {
        Layout.fillWidth: true
        Label { text: app.queue.length; color: app.dim; Layout.fillWidth: true }
        AppButton { text: app.tr(app.sourceOpen?"Закрыть":"Добавить видео"); symbol: app.sourceOpen?"close":"plus"; enabled: app.room.canControl; onClicked: { if(app.sourceOpen)app.sourceOpen=false;else app.openSource("queueAdd") } }
    }
    ColumnLayout {
        visible: app.sourceOpen
        Layout.fillWidth: true
        spacing: 12
        Label { text: app.tr("Ссылка на видео"); color: app.dim; font.pixelSize: 12 }
        AppField { id: sourceField; objectName: "sourceInput"; placeholderText: "https://…"; maximumLength: 2048; selectByMouse: true; Layout.fillWidth: true; onAccepted: if(add.enabled)add.clicked() }
        RowLayout {
            spacing:10
            Rectangle {
                implicitWidth:choices.implicitWidth+6;implicitHeight:42;radius:10;color:app.soft;border.color:app.rule
                ButtonGroup { id:modeGroup;exclusive:true }
                RowLayout {
                    id:choices;anchors.fill:parent;anchors.margins:3;spacing:2
                    Repeater {
                        model:[{type:"source",text:"Сейчас"},{type:"queueAdd",text:"В очередь"}]
                        delegate:AppButton {
                            id:choice;required property var modelData
                            text:app.tr(modelData.text);checkable:true;checked:app.sourceMode===modelData.type;ButtonGroup.group:modeGroup
                            onClicked:app.sourceMode=modelData.type
                            background:Rectangle { radius:7;color:choice.checked?app.selection:choice.hovered?app.hover:"transparent";border.width:choice.activeFocus?2:0;border.color:app.ink }
                        }
                    }
                }
            }
            AppButton {
                id: add
                text: app.tr(app.sourceMode==="source"?"Смотреть":"Добавить")
                primary: true
                enabled: sourceField.text.trim().length>0 && app.connected && app.room.canControl
                onClicked: {
                    var raw=sourceField.text, action=app.sourceMode
                    app.send(action,{url:raw,sourceVersion:app.sourceIntent},function(reply){
                        if(reply.ok){if(sourceField.text===raw)sourceField.clear();app.sourceOpen=false;if(action==="source")app.navigate("watch")}
                        else if(reply.code==="STALE_SOURCE")app.sourceIntent=app.s.sourceVersion
                    })
                }
            }
            Item { Layout.fillWidth:true }
        }
        Label { text: "YouTube · Rutube · VK Video · Google Drive · MP4 / HLS"; wrapMode: Text.Wrap; color: app.dim; font.pixelSize: 11; Layout.fillWidth: true }
    }
    ListView {
        id: entries
        Layout.fillWidth: true; Layout.fillHeight: true
        clip: true; spacing: 1
        model: app.queueModel
        ScrollBar.vertical: ScrollBar {}
        delegate: ItemDelegate {
            required property string entryId
            required property string title
            required property bool canRemove
            width: entries.width
            height: Math.max(62,queueTitle.implicitHeight+20)
            contentItem: RowLayout {
                Label { id: queueTitle; text: title; textFormat: Text.PlainText; wrapMode: Text.Wrap; Layout.fillWidth: true }
                AppButton { symbol:"play"; hint:app.tr("Смотреть"); enabled:app.connected&&app.room.canControl; onClicked:app.send("queuePlay",{id:entryId}) }
                AppButton { symbol:"close"; hint:app.tr("Убрать"); enabled:app.connected&&canRemove; onClicked:app.send("queueRemove",{id:entryId}) }
            }
        }
        ColumnLayout {
            anchors.centerIn: parent
            visible: entries.count===0 && !app.sourceOpen
            spacing: 16
            Label { text:app.tr("Очередь пуста"); font.pixelSize:18; font.weight:Font.DemiBold; Layout.alignment:Qt.AlignHCenter }
            AppButton { text:app.tr("Добавить видео"); symbol:"plus"; Layout.alignment:Qt.AlignHCenter; enabled:app.room.canControl; onClicked:app.openSource("queueAdd") }
        }
    }
    Rectangle { Layout.preferredHeight:1; color:app.rule; Layout.fillWidth:true }
    RowLayout {
        Label { text:app.tr("Следующее автоматически"); color:app.dim; wrapMode:Text.Wrap; Layout.fillWidth:true }
        Switch { checked:app.room.autoplay===true; enabled:app.connected&&app.room.isHost; Accessible.name:app.tr("Следующее автоматически"); onToggled:app.send("roomControls",{autoplay:checked}) }
    }
}
