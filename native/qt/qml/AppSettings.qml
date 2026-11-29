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
    Dialog {
        id:updateConfirm;anchors.centerIn:parent;modal:true;title:app.tr("Установить обновление?")
        Label { text:Updates.version;textFormat:Text.PlainText }
        footer:DialogButtonBox {
            Button { text:app.tr("Отмена");DialogButtonBox.buttonRole:DialogButtonBox.RejectRole }
            Button { text:app.tr("Установить");DialogButtonBox.buttonRole:DialogButtonBox.AcceptRole }
        }
        onAccepted:Updates.install()
    }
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
                    CheckBox { text:app.tr("Движущийся фон");checked:app.backgroundMotion;onToggled:Client.setUiMotion(checked) }
                }
                Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule }
                ColumnLayout {
                    Layout.fillWidth:true;spacing:12
                    Label { text:app.tr("Адрес сервера");color:app.ink;font.weight:Font.DemiBold }
                    AppField { text:screen.serverDraft;onTextEdited:screen.serverDraft=text;selectByMouse:true;maximumLength:4096;Layout.fillWidth:true;placeholderText:"https://…" }
                    RowLayout {
                        Layout.fillWidth:true;spacing:16
                        AppButton { text:"wwatcher · 170.168.16.240";hint:"https://170.168.16.240/";onClicked:screen.serverDraft="https://170.168.16.240/" }
                        AppButton { text:app.tr("Подключиться");primary:true;enabled:screen.serverDraft.trim().length>0;onClicked:if(Client.connectServer(screen.serverDraft.trim()))screen.serverDraft=String(Client.serverUrl) }
                        Label { text:app.tr("Подключение…");color:app.dim;visible:!app.ready&&!Client.connectionError;Layout.fillWidth:true }
                    }
                    Label { text:app.tr(Client.connectionError);visible:text.length>0;textFormat:Text.PlainText;wrapMode:Text.Wrap;color:app.errorInk;Layout.fillWidth:true }
                }
                Rectangle { Layout.fillWidth:true;Layout.preferredHeight:1;color:app.rule }
                ColumnLayout {
                    Layout.fillWidth:true;spacing:12
                    Label { text:app.tr("Обновления");color:app.ink;font.weight:Font.DemiBold }
                    Label {
                        Layout.fillWidth:true;color:Updates.state==="error"?app.errorInk:app.dim;wrapMode:Text.Wrap;textFormat:Text.PlainText
                        text:Updates.state==="checking"?app.tr("Проверяем обновления…"):Updates.state==="current"?app.tr("Установлена последняя версия"):Updates.state==="available"?app.tr("Доступна новая версия")+" "+Updates.version:Updates.state==="downloading"?app.tr("Загрузка…")+" "+Math.round(100*Updates.progress)+"%":Updates.state==="ready"?app.tr("Обновление проверено и готово к установке"):Updates.state==="installed"?app.tr("Обновление установлено. Перезапусти приложение."):Updates.state==="installer"?app.tr("Установщик открыт. Следуй его шагам."):Updates.state==="error"?app.tr("Не удалось проверить обновление. Повтори или открой все сборки."):app.tr("Установлена версия %s").replace("%s",Client.nativeVersion)
                    }
                    RowLayout {
                        Layout.fillWidth:true;spacing:12
                        AppButton { text:app.tr("Проверить");enabled:Updates.state!=="checking"&&Updates.state!=="downloading"&&Updates.state!=="installed";onClicked:Updates.check() }
                        AppButton { text:app.tr("Скачать обновление");visible:Updates.state==="available";primary:true;onClicked:Updates.download() }
                        AppButton { text:app.tr("Установить");visible:Updates.state==="ready";primary:true;onClicked:updateConfirm.open() }
                        AppButton { text:app.tr("Перезапустить");visible:Updates.state==="installed";primary:true;onClicked:Updates.restart() }
                        AppButton { text:app.tr("Все сборки");onClicked:Updates.openReleases() }
                    }
                }
                Item { Layout.preferredHeight:24 }
            }
        }
    }
}
