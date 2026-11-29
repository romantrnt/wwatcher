import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ColumnLayout {
    id: people
    required property var app
    spacing: 16
    ListView {
        id: list
        Layout.fillWidth:true;Layout.fillHeight:true
        clip:true;spacing:8
        model:app.memberModel
        ScrollBar.vertical:ScrollBar{}
        delegate: Frame {
            id: peer
            required property string personId
            required property string displayName
            required property bool isSelf
            required property bool isHost
            required property real gain
            required property bool muted
            property var desired: { var revision=app.peerRevision;return app.mix(peer.personId,peer.gain,peer.muted) }
            width:list.width
            padding:16
            background:Rectangle{color:app.soft;radius:10}
            ColumnLayout {
                width:parent.width
                spacing:12
                Label{text:peer.isSelf?app.tr("Ты"):peer.displayName||app.tr("Гость");font.weight:Font.DemiBold;wrapMode:Text.Wrap;textFormat:Text.PlainText;Layout.fillWidth:true}
                Label{text:app.tr(peer.isHost?"Ведущий":"Участник");color:app.dim;font.pixelSize:11}
                RowLayout {
                    visible:!peer.isSelf
                    AppSlider {
                        id:gain
                        from:0;to:100;stepSize:1
                        value:peer.desired.gain*100
                        Layout.fillWidth:true
                        Accessible.name:app.tr("Громкость собеседника")+": "+peer.displayName
                        onMoved:app.changeMix(peer.personId,{gain:value/100})
                    }
                    Label{text:Math.round(peer.desired.gain*100)+"%";color:app.dim;font.pixelSize:11;Layout.minimumWidth:32}
                    AppButton{symbol:peer.desired.muted?"volume_off":"volume";hint:app.tr(peer.desired.muted?"Вернуть голос":"Заглушить собеседника");onClicked:app.changeMix(peer.personId,{muted:!peer.desired.muted})}
                }
            }
        }
    }
    Label{text:app.tr("Громкость голоса");color:app.dim;font.pixelSize:12}
    AppSlider{from:0;to:100;value:app.prefs.voiceVolume===undefined?100:app.prefs.voiceVolume;Layout.fillWidth:true;Accessible.name:app.tr("Громкость голоса");onMoved:app.send("preferences",{values:{voiceVolume:value}})}
}
