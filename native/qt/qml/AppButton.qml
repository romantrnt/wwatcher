import QtQuick
import QtQuick.Controls

Button {
    id: control
    property string symbol: ""
    property bool primary: false
    property string hint: ""
    property bool compact: false
    implicitHeight: compact ? 30 : 36
    implicitWidth: Math.max(text.length ? 76 : 36, implicitContentWidth + leftPadding + rightPadding)
    leftPadding: text.length ? 12 : 8
    rightPadding: leftPadding
    spacing: 8
    hoverEnabled: true
    icon.source: symbol ? "qrc:/wwatcher/assets/icons/" + symbol + ".svg" : ""
    icon.width: 16
    icon.height: 16
    icon.color: primary ? palette.highlightedText : palette.buttonText
    palette.buttonText: ApplicationWindow.window ? (primary ? ApplicationWindow.window.palette.highlightedText : ApplicationWindow.window.palette.text) : (primary ? "#171719" : "#efeff1")
    Accessible.name: text || hint
    ToolTip.visible: hovered && hint.length > 0
    ToolTip.delay: 600
    ToolTip.text: hint
    background: Rectangle {
        radius: 8
        color: control.primary ? control.palette.highlight : control.down ? control.palette.mid : control.hovered ? control.palette.midlight : control.palette.button
        border.width: control.activeFocus ? 2 : control.primary ? 0 : 1
        border.color: control.activeFocus ? (control.primary ? control.palette.highlightedText : control.palette.highlight) : control.palette.mid
        opacity: control.enabled ? (control.down ? 0.8 : 1) : 0.5
    }
}
