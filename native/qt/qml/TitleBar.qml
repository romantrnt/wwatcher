import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Rectangle {
    id: bar
    required property var app
    height: 48
    color: app.barColor
    MouseArea {
        anchors.fill: parent
        acceptedButtons: Qt.LeftButton
        onPressed: app.startSystemMove()
        onDoubleClicked: app.toggleMaximize()
    }
    RowLayout {
        anchors.fill: parent
        spacing: 0
        Item { Layout.preferredWidth: 16 }
        Image { source: "qrc:/wwatcher/assets/wordmark-" + (app.light ? "black" : "white") + ".png"; sourceSize.width: 240; fillMode: Image.PreserveAspectFit; Layout.preferredWidth: 116; Layout.preferredHeight: 25 }
        ToolButton {
            text: "···"
            font.pixelSize: 18
            Accessible.name: app.tr("Меню приложения")
            onClicked: appMenu.popup()
            Menu {
                id: appMenu
                MenuItem { text: app.tr("Настройки приложения"); onTriggered: app.settingsDialog.open() }
                MenuItem { text: app.tr("Горячие клавиши"); onTriggered: app.shortcutsDialog.open() }
            }
        }
        Label { text: app.settingsOpen ? app.tr("Настройки приложения") : app.inRoom ? app.room.title || app.tr("Комната") : app.tr("Комнаты"); textFormat: Text.PlainText; color: app.dim; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight; Layout.fillWidth: true; Layout.leftMargin: 40; Layout.rightMargin: 40; font.pixelSize: 12 }
        Repeater {
            model: ["minimize", "maximize", "close"]
            delegate: ToolButton {
                id: windowButton
                required property string modelData
                Layout.preferredWidth: 46
                Layout.fillHeight: true
                Accessible.name: app.tr(modelData === "close" ? "Закрыть окно" : modelData === "minimize" ? "Свернуть окно" : app.visibility === Window.Maximized ? "Восстановить окно" : "Развернуть окно")
                background: Rectangle { color: windowButton.hovered ? windowButton.modelData === "close" ? "#c93838" : app.selection : "transparent" }
                contentItem: Item {
                    Rectangle { visible: windowButton.modelData === "minimize"; width: 12; height: 1; color: windowButton.hovered && windowButton.modelData === "close" ? "white" : app.ink; anchors.centerIn: parent }
                    Rectangle { visible: windowButton.modelData === "maximize"; width: 11; height: 10; color: "transparent"; border.color: app.ink; anchors.centerIn: parent }
                    Canvas {
                        visible: windowButton.modelData === "close"
                        anchors.centerIn: parent
                        width: 12; height: 12
                        property color line: windowButton.hovered ? "white" : app.ink
                        onLineChanged: requestPaint()
                        onPaint: { var c=getContext("2d"); c.clearRect(0,0,width,height); c.strokeStyle=line; c.lineWidth=1; c.beginPath(); c.moveTo(1,1); c.lineTo(11,11); c.moveTo(11,1); c.lineTo(1,11); c.stroke(); }
                    }
                }
                onClicked: { if (modelData === "close") app.close(); else if (modelData === "minimize") app.showMinimized(); else app.toggleMaximize(); }
            }
        }
    }
    Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: app.rule }
}
