import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Wwatcher.Native 1.0

FocusScope {
    id: screen
    required property var app
    property var returnFocus: null
    property string serverDraft: ""
    function open() {
        if (app.full) app.toggleFullscreen()
        if (!app.settingsOpen) { returnFocus=app.activeFocusItem;serverDraft=String(Client.serverUrl) }
        app.settingsOpen=true
        back.forceActiveFocus()
    }
    function close() {
        app.settingsOpen=false
        Qt.callLater(function(){if(returnFocus&&returnFocus.visible&&returnFocus.enabled)returnFocus.forceActiveFocus()})
    }
    parent: app.contentItem.parent
    z: 10
    y: app.header ? app.header.height : 48
    width: app.width
    height: app.height-y
    property real reveal: app.settingsOpen ? 1 : 0
    x: width*(1-reveal)
    visible: app.settingsOpen || transition.running
    enabled: app.settingsOpen
    Behavior on reveal { NumberAnimation { id:transition;duration:160;easing.type:Easing.OutCubic } }
    Keys.onEscapePressed: function(event) { close();event.accepted=true }
    Rectangle { anchors.fill:parent;color:app.barColor;opacity:0.97 }
    MouseArea { anchors.fill:parent;onPressed:function(mouse){mouse.accepted=true} }
    ColumnLayout {
        anchors.fill:parent;spacing:0
        RowLayout {
            Layout.fillWidth:true;Layout.preferredHeight:72;Layout.leftMargin:24;Layout.rightMargin:32;spacing:16
            AppButton { id:back;text:app.tr("Назад");symbol:"back";onClicked:screen.close() }
            Label { text:app.tr("Настройки приложения");color:app.ink;font.pixelSize:22;font.weight:Font.DemiBold;Layout.fillWidth:true }
            Label { text:Client.nativeVersion;color:app.dim;font.pixelSize:12 }
        }
        Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule }
        ScrollView {
            Layout.fillWidth:true;Layout.fillHeight:true;clip:true
            contentWidth:availableWidth
            ColumnLayout {
                width:Math.min(720,parent.width-64);x:32;y:24;spacing:24
                ColumnLayout {
                    Layout.fillWidth:true;spacing:16
                    RowLayout {
                        Layout.fillWidth:true;spacing:24
                        Label { text:app.tr("Язык");color:app.ink;Layout.fillWidth:true }
                        AppComboBox {
                            Layout.preferredWidth:220
                            model:[{code:"ru",label:"Русский"},{code:"en",label:"English"},{code:"zh",label:"中文"}]
                            textRole:"label";valueRole:"code"
                            currentIndex:Client.uiLanguage==="en"?1:Client.uiLanguage==="zh"?2:0
                            Accessible.name:app.tr("Язык")
                            onActivated:Client.setUiLanguage(currentValue)
                        }
                    }
                    RowLayout {
                        Layout.fillWidth:true;spacing:24
                        Label { text:app.tr("Тема");color:app.ink;Layout.fillWidth:true }
                        AppComboBox {
                            Layout.preferredWidth:220
                            model:[{code:"system",label:app.tr("Системная")},{code:"light",label:app.tr("Светлая тема")},{code:"dark",label:app.tr("Тёмная тема")}]
                            textRole:"label";valueRole:"code"
                            currentIndex:Client.uiThemeMode==="light"?1:Client.uiThemeMode==="dark"?2:0
                            Accessible.name:app.tr("Тема")
                            onActivated:Client.setUiThemeMode(currentValue)
                        }
                    }
                    CheckBox { text:app.tr("Движущийся фон");checked:app.backgroundMotion;onToggled:app.backgroundMotion=checked }
                }
                Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule }
                ColumnLayout {
                    Layout.fillWidth:true;spacing:12
                    Label { text:app.tr("Адрес сервера");color:app.ink;font.weight:Font.DemiBold }
                    AppField { text:screen.serverDraft;onTextEdited:screen.serverDraft=text;selectByMouse:true;maximumLength:4096;Layout.fillWidth:true;placeholderText:"https://…" }
                    RowLayout {
                        Layout.fillWidth:true;spacing:16
                        AppButton { text:app.tr("Подключиться");primary:true;enabled:screen.serverDraft.trim().length>0;onClicked:if(Client.connectServer(screen.serverDraft.trim()))screen.serverDraft=String(Client.serverUrl) }
                        Label { text:app.tr("Подключение…");color:app.dim;visible:!app.ready&&!Client.connectionError;Layout.fillWidth:true }
                    }
                    Label { text:app.tr(Client.connectionError);visible:text.length>0;textFormat:Text.PlainText;wrapMode:Text.Wrap;color:app.errorInk;Layout.fillWidth:true }
                }
                Item { Layout.preferredHeight:24 }
            }
        }
    }
}
