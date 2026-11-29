import QtQuick
import QtQuick.Controls

Dialog {
    id:dialog
    required property var app
    modal:true
    focus:true
    width:Math.min(560,app.width-48)
    padding:24
    anchors.centerIn:parent
    closePolicy:Popup.CloseOnEscape|Popup.CloseOnPressOutside
    background:Rectangle { radius:16;color:dialog.app.barColor;border.color:dialog.app.rule }
    Overlay.modal:Rectangle { color:"#66000000" }
    header:Label {
        text:dialog.title
        textFormat:Text.PlainText
        color:dialog.app.ink
        font.pixelSize:20
        font.weight:Font.DemiBold
        wrapMode:Text.Wrap
        padding:24
        bottomPadding:0
    }
}
