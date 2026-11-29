import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Rectangle {
    id: transport
    required property var app
    property real seekVersion: -1
    property real seekPosition: 0
    property bool dragging: false
    property bool playPending: false
    property bool requestedPlaying: false
    property real requestedVersion: -1
    readonly property var playback: app.transport
    implicitHeight: 102
    color: app.panel
    Timer { id: retryTimer; interval: 3000; onTriggered: transport.playPending = false }
    Connections {
        target: app
        function onSnapshotChanged() { if (transport.playPending && (transport.playback.playing !== transport.requestedPlaying || app.s.sourceVersion !== transport.requestedVersion || !app.connected)) { transport.playPending=false; retryTimer.stop(); } }
    }
    ColumnLayout {
        anchors.fill: parent; anchors.margins: 16; spacing: 8
        RowLayout {
            spacing: 16
            Label { text: app.time(seek.pressed ? seek.value : transport.playback.position || 0); font.pixelSize: 11; font.features: {"tnum": 1}; color: app.dim; Layout.minimumWidth: 36 }
            AppSlider {
                id: seek
                Layout.fillWidth: true
                from: 0; to: Math.max(1, transport.playback.duration || 0)
                value: 0
                Binding { target: seek; property: "value"; value: Math.min(seek.to,transport.playback.position || 0); when: !seek.pressed; restoreMode: Binding.RestoreNone }
                enabled: app.connected && app.room.canControl && transport.playback.ready && transport.playback.duration > 0
                Accessible.name: app.tr("Позиция видео")
                onPressedChanged: {
                    if (pressed) { transport.dragging=true; transport.seekVersion=app.s.sourceVersion; transport.seekPosition=value; }
                    else if (transport.dragging) { transport.dragging=false; app.send("seek",{position:transport.seekPosition,sourceVersion:transport.seekVersion}); }
                }
                onMoved: { if (pressed)transport.seekPosition=value;else app.send("seek",{position:value,sourceVersion:app.s.sourceVersion}); }
            }
            Label { text: app.time(transport.playback.duration || 0); font.pixelSize: 11; font.features: {"tnum": 1}; color: app.dim; Layout.minimumWidth: 36; horizontalAlignment: Text.AlignRight }
        }
        RowLayout {
            spacing: 8
            AppButton {
                symbol: transport.playback.playing && !transport.playback.blocked ? "pause" : "play"
                primary: true
                hint: app.tr(transport.playback.blocked ? "Включить видео" : transport.playback.playing ? "Пауза" : "Воспроизвести")
                enabled: !transport.playPending && ((app.connected && app.room.canControl && transport.playback.ready) || transport.playback.blocked)
                onClicked: { transport.playPending=true; transport.requestedPlaying=transport.playback.playing; transport.requestedVersion=app.s.sourceVersion; retryTimer.restart(); app.send(transport.playback.blocked ? "unlock" : "playPause",{},function(r){if(!r.ok)transport.playPending=false;}); }
            }
            AppButton { symbol: "next"; hint: app.tr("Следующее видео"); enabled: app.connected && app.room.canControl && app.queue.length > 0; onClicked: app.send("queueNext",{}) }
            AppButton { symbol: app.prefs.muted ? "volume_off" : "volume"; hint: app.tr(app.prefs.muted ? "Включить звук видео" : "Выключить звук видео"); onClicked: app.send("preferences",{values:{muted:!app.prefs.muted}}) }
            AppSlider { from: 0; to: 100; value: app.prefs.volume === undefined ? 100 : app.prefs.volume; Layout.preferredWidth: 84; Accessible.name: app.tr("Громкость видео"); onMoved: app.send("preferences",{values:{volume:value}}) }
            Label { text: transport.playPending ? app.tr("Применяем…") : transport.playback.status || (!app.room.canControl ? app.tr("Управляет только ведущий") : ""); color: app.dim; font.pixelSize: 11; elide: Text.ElideRight; Layout.fillWidth: true }
            AppButton { symbol: "refresh"; hint: app.tr("Синхронизировать"); enabled: app.connected && transport.playback.ready; onClicked: app.send("resync",{}) }
            AppButton { symbol: "fullscreen"; hint: app.tr("Во весь экран"); onClicked: app.toggleFullscreen() }
        }
    }
    Rectangle { width: parent.width; height: 1; color: app.rule }
}
