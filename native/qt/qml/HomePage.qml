import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ScrollView {
    id: home
    required property var app
    contentWidth: availableWidth
    clip: true
    ColumnLayout {
        width: home.availableWidth
        spacing: 20
        Item { Layout.preferredHeight: 10 }
        Label { text: app.tr(app.page === "create" ? "Новая комната" : app.page === "join" ? "Войти по приглашению" : "Комнаты"); font.pixelSize: 26; font.weight: Font.DemiBold; Layout.fillWidth: true }
        Label { visible: app.connectionError.length > 0; text: app.tr(app.connectionError); wrapMode: Text.Wrap; color: app.errorInk; Layout.fillWidth: true }
        AppButton { visible:app.connectionError.length>0;text:app.tr("Повторить");onClicked:app.reconnect() }
        RowLayout {
            visible: app.page === "rooms"
            AppButton { text: app.tr("Новая комната"); symbol: "plus"; primary: true; onClicked: app.navigate("create") }
            AppButton { text: app.tr("Войти по приглашению"); symbol: "share"; onClicked: app.navigate("join") }
            Item { Layout.fillWidth: true }
        }
        ColumnLayout {
            visible: app.page === "create"
            Layout.maximumWidth: 560
            Layout.fillWidth: true
            spacing: 12
            Label { text: app.tr("Название комнаты"); color: app.dim; font.pixelSize: 12 }
            AppField { id: title; placeholderText: app.tr("Необязательно"); maximumLength: 64; Layout.fillWidth: true; selectByMouse: true }
            Label { text: app.tr("Доступ к комнате"); color: app.dim; font.pixelSize: 12; Layout.topMargin: 8 }
            RowLayout {
                RadioButton { id: privateRoom; text: app.tr("Приватная"); checked: true }
                RadioButton { text: app.tr("Публичная") }
            }
            Label { text: app.tr("Ссылка на видео"); color: app.dim; font.pixelSize: 12 }
            AppField { id: url; placeholderText: app.tr("Можно добавить позже"); Layout.fillWidth: true; selectByMouse: true; maximumLength: 2048 }
            AppButton {
                text: app.tr("Создать комнату"); symbol: "plus"; primary: true
                enabled: app.ready && !app.busy
                Layout.topMargin: 12
                onClicked: { var args={visibility:privateRoom.checked?"private":"public",title:title.text}; if(url.text.trim())args.url=url.text; app.send("create",args); }
            }
        }
        ColumnLayout {
            visible: app.page === "join"
            Layout.maximumWidth: 560
            Layout.fillWidth: true
            spacing: 12
            Label { text: app.tr("Ссылка на комнату"); color: app.dim; font.pixelSize: 12 }
            AppField { id: invite; placeholderText: "https://…/r/…"; Layout.fillWidth: true; selectByMouse: true; maximumLength: 2048; onAccepted: if(joinButton.enabled)joinButton.clicked() }
            AppButton { id: joinButton; text: app.tr("Войти"); symbol: "share"; primary: true; enabled: app.ready && !app.busy && invite.text.trim().length > 0; onClicked: app.send("join",{invitation:invite.text}) }
        }
        ColumnLayout {
            visible: app.page === "rooms"
            Layout.fillWidth: true
            spacing: 12
            Label { text: app.tr("Публичные комнаты"); font.weight: Font.DemiBold; Layout.topMargin: 20 }
            BusyIndicator { running: !app.ready&&!app.connectionError; visible: running; Layout.alignment: Qt.AlignHCenter }
            Label { visible: (app.ready||!!app.connectionError) && app.publicRooms.length === 0; text: app.tr(app.discovery.status === "unavailable"||!!app.connectionError ? "Список временно недоступен" : "Публичных комнат пока нет"); color: app.dim; Layout.topMargin: 20 }
            Repeater {
                model: app.publicRooms
                delegate: ItemDelegate {
                    id: publicRoom
                    required property var modelData
                    Layout.fillWidth: true
                    implicitHeight: 64
                    text: (modelData.title || app.tr("Комната без названия")) + " · " + modelData.participants
                    icon.source: "qrc:/wwatcher/assets/icons/people.svg"
                    icon.color: app.ink
                    contentItem: RowLayout { spacing:12; ToolButton { icon.source:"qrc:/wwatcher/assets/icons/people.svg";icon.color:app.ink;display:AbstractButton.IconOnly;Layout.preferredWidth:24;Layout.preferredHeight:24;focusPolicy:Qt.NoFocus;enabled:false;background:null } Label { text:publicRoom.text; textFormat:Text.PlainText; elide:Text.ElideRight; Layout.fillWidth:true } }
                    background: Rectangle { color: app.panel; radius: 10 }
                    onClicked: app.send("join",{invitation:"/r/"+modelData.id})
                }
            }
        }
        Item { Layout.preferredHeight: 20 }
    }
}
