import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Wwatcher.Native 1.0

ScrollView {
    id: settings
    required property var app
    property bool editingName: false
    property bool editingAccess: false
    property bool savingAccess: false
    property string accessTitle: ""
    property string accessVisibility: "private"
    property string targetTitle: ""
    property string targetVisibility: ""
    property string saveStatus: ""
    contentWidth: availableWidth
    clip: true
    function update() {
        if(!editingName && !name.activeFocus)name.text=app.prefs.nickname||""
        if(savingAccess && app.room.title===targetTitle && app.room.visibility===targetVisibility){savingAccess=false;editingAccess=false;saveStatus="Сохранено";timeout.stop()}
        if(!editingAccess && !savingAccess){accessTitle=app.room.title||"";accessVisibility=app.room.visibility||"private";title.text=accessTitle}
    }
    Component.onCompleted: update()
    Connections { target: app; function onSnapshotChanged(){settings.update()} }
    Timer { id: timeout; interval: 6000; onTriggered:{settings.savingAccess=false;settings.saveStatus="Изменения не подтверждены. Попробуй ещё раз."} }
    ColumnLayout {
        width: settings.availableWidth
        spacing: 14
        Label { text:app.tr("Твоё имя");color:app.dim;font.pixelSize:12 }
        AppField { id:name;Layout.fillWidth:true;maximumLength:32;selectByMouse:true;onTextEdited:settings.editingName=true }
        AppButton { text:app.tr("Сохранить");onClicked:{var value=name.text;app.send("preferences",{values:{nickname:value}},function(r){if(r.ok&&name.text===value)settings.editingName=false})} }
        Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule;Layout.topMargin:10 }
        RowLayout {
            Label { text:app.tr("Язык");Layout.fillWidth:true }
            AppComboBox {
                id:language
                model:[{code:"ru",label:"Русский"},{code:"en",label:"English"},{code:"zh",label:"中文"}]
                textRole:"label";valueRole:"code"
                currentIndex:app.lang==="en"?1:app.lang==="zh"?2:0
                displayText:app.lang==="zh"?"中文":app.lang.toUpperCase()
                onActivated:Client.setUiLanguage(currentValue)
            }
        }
        RowLayout {
            Label { text:app.tr("Тема");Layout.fillWidth:true }
            AppComboBox { model:[app.tr("Системная"),app.tr("Светлая тема"),app.tr("Тёмная тема")];currentIndex:Client.uiThemeMode==="light"?1:Client.uiThemeMode==="dark"?2:0;onActivated:Client.setUiThemeMode(["system","light","dark"][currentIndex]) }
        }
        Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule;Layout.topMargin:10;visible:app.room.isHost }
        Label { visible:app.room.isHost;text:app.tr("Доступ к комнате");font.weight:Font.DemiBold;Layout.topMargin:8 }
        Label { visible:app.room.isHost;text:app.tr("Сейчас")+": "+app.tr(app.room.visibility==="public"?"Публичная":"Приватная");color:app.dim;font.pixelSize:12 }
        RowLayout {
            visible:app.room.isHost
            RadioButton { text:app.tr("Приватная");checked:settings.accessVisibility==="private";enabled:!settings.savingAccess;onClicked:{settings.accessVisibility="private";settings.editingAccess=true;settings.saveStatus="Несохранённые изменения"} }
            RadioButton { text:app.tr("Публичная");checked:settings.accessVisibility==="public";enabled:!settings.savingAccess;onClicked:{settings.accessVisibility="public";settings.editingAccess=true;settings.saveStatus="Несохранённые изменения"} }
        }
        Label { visible:app.room.isHost;text:app.tr("Название комнаты");color:app.dim;font.pixelSize:12 }
        AppField { id:title;visible:app.room.isHost;Layout.fillWidth:true;maximumLength:64;selectByMouse:true;enabled:!settings.savingAccess;onTextEdited:{settings.accessTitle=text;settings.editingAccess=true;settings.saveStatus="Несохранённые изменения"} }
        AppButton {
            visible:app.room.isHost
            text:app.tr(settings.savingAccess?"Сохраняем…":"Сохранить")
            enabled:app.connected&&!settings.savingAccess&&(settings.accessTitle.trim()!==app.room.title||settings.accessVisibility!==app.room.visibility)
            onClicked:{settings.targetTitle=settings.accessTitle.trim();settings.targetVisibility=settings.accessVisibility;settings.savingAccess=true;settings.saveStatus="Сохраняем…";timeout.restart();app.send("visibility",{title:settings.targetTitle,visibility:settings.targetVisibility},function(r){if(!r.ok){settings.savingAccess=false;settings.saveStatus="Изменения не подтверждены. Попробуй ещё раз.";timeout.stop()}})}
        }
        Label { visible:app.room.isHost&&text.length>0;text:app.tr(settings.saveStatus);color:app.dim;font.pixelSize:11;wrapMode:Text.Wrap;Layout.fillWidth:true }
        RowLayout {
            visible:app.room.isHost
            Label { text:app.tr("Управляет только ведущий");wrapMode:Text.Wrap;Layout.fillWidth:true }
            Switch { checked:app.room.hostOnly===true;enabled:app.connected;onToggled:app.send("roomControls",{hostOnly:checked}) }
        }
        Item { Layout.preferredHeight:10 }
    }
}
