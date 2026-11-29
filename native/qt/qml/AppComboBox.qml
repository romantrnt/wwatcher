import QtQuick
import QtQuick.Controls

ComboBox {
    id: control
    implicitHeight: 36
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
