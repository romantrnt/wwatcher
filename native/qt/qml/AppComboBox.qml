import QtQuick
import QtQuick.Controls

ComboBox {
    id: control
    implicitHeight: 36
    implicitWidth: Math.max(160, contentItem.implicitWidth + leftPadding + rightPadding)
    contentItem: Text {
        text: control.displayText
        font: control.font
        color: control.palette.text
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    leftPadding: 10
    rightPadding: 28
    background: Rectangle {
        radius: 8
        color: control.palette.button
        border.color: control.activeFocus ? control.palette.highlight : control.palette.mid
        border.width: control.activeFocus ? 2 : 1
        opacity: control.enabled ? 1 : 0.5
    }
}
