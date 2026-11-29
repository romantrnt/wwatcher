import QtQuick
import QtQuick.Controls

Slider {
    id: control
    implicitHeight: 28
    implicitWidth: 160
    leftPadding: 7
    rightPadding: 7
    hoverEnabled: true
    background: Rectangle {
        x: control.leftPadding
        y: control.topPadding + control.availableHeight / 2 - height / 2
        width: control.availableWidth
        height: 4
        radius: 2
        color: control.palette.mid
        opacity: control.enabled ? 1 : 0.5
        Rectangle {
            width: control.visualPosition * parent.width
            height: parent.height
            radius: parent.radius
            color: control.palette.text
        }
    }
    handle: Rectangle {
        x: control.leftPadding + control.visualPosition * (control.availableWidth - width)
        y: control.topPadding + control.availableHeight / 2 - height / 2
        width: 14
        height: 14
        radius: 7
        color: control.enabled ? control.palette.text : control.palette.mid
        border.color: control.activeFocus ? control.palette.highlight : control.palette.window
        border.width: 2
        scale: control.pressed ? 1.12 : 1
    }
}
