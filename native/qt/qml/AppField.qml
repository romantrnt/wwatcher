import QtQuick
import QtQuick.Controls

TextField {
    id: field
    implicitHeight: 38
    leftPadding: 11
    rightPadding: 11
    topPadding: 8
    bottomPadding: 8
    selectByMouse: true
    color: palette.text
    placeholderTextColor: palette.placeholderText
    selectionColor: palette.highlight
    selectedTextColor: palette.highlightedText
    background: Rectangle {
        radius: 8
        color: field.enabled ? field.palette.base : field.palette.alternateBase
        border.color: field.activeFocus ? field.palette.highlight : field.palette.mid
        border.width: field.activeFocus ? 2 : 1
    }
}
