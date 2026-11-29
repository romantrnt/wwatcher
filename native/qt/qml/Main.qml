import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import QtMultimedia
import Wwatcher.Native 1.0
import "Strings.js" as Copy

ApplicationWindow {
    id: root
    objectName: "wwatcherNativeWindow"
    property bool bootReady: false
    visible: bootReady
    width: 1280; height: 820
    minimumWidth: 800; minimumHeight: 600
    flags: Qt.Window | Qt.FramelessWindowHint
    title: inRoom ? (room.title || tr("Комната"))+" · wwatcher" : "wwatcher"
    property var snapshot: Client.snapshot
    readonly property var s: snapshot || ({})
    readonly property bool ready: !!snapshot && typeof s.route === "string"
    readonly property bool inRoom: ready && s.route === "room"
    readonly property bool connected: !!(s.connection && s.connection.connected)
    readonly property bool busy: s.busy === true
    readonly property var room: s.room || ({id:"",title:"",canControl:false,isHost:false,hostOnly:false,autoplay:true,visibility:"private",invitePath:""})
    readonly property var prefs: s.preferences || ({language:"ru",theme:"dark",nickname:"",volume:100,voiceVolume:100,muted:false})
    readonly property var transport: s.transport || ({position:0,duration:0,ready:false,playing:false,blocked:false,loading:false,status:""})
    readonly property var voice: s.voice || ({enabled:false,status:""})
    readonly property var discovery: s.discovery || ({status:"loading",rooms:[]})
    readonly property var queue: s.queue || []
    readonly property var members: s.members || []
    readonly property var messages: s.messages || []
    readonly property var publicRooms: discovery.rooms || []
    readonly property string lang: Client.uiLanguage
    readonly property bool light: Client.uiTheme === "light"
    readonly property bool full: visibility === Window.FullScreen
    readonly property bool displayLight: light && !full
    readonly property color ink: displayLight ? "#202023" : "#efeff1"
    readonly property color dim: displayLight ? "#5d5d65" : "#a9a9b0"
    readonly property color barColor: displayLight ? "#f5f5f6" : "#161617"
    readonly property color panel: displayLight ? "#edf9f9fa" : "#eb141416"
    readonly property color soft: displayLight ? "#ebf0f0f2" : "#e61f1f22"
    readonly property color rule: displayLight ? "#24141418" : "#20ffffff"
    readonly property color selection: displayLight ? "#e7e7ea" : "#303034"
    readonly property color hover: displayLight ? "#0b000000" : "#10ffffff"
    readonly property color errorInk: displayLight ? "#a52d2d" : "#ffb3ab"
    readonly property string connectionError: Client.connectionError || ""
    property string page: "rooms"
    property bool settingsOpen: false
    property bool chatOpen: false
    property bool sourceOpen: false
    property string sourceMode: "source"
    property real sourceIntent: 0
    property string feedback: ""
    property string currentRoom: ""
    readonly property bool backgroundMotion: Client.uiMotion
    property bool wasMaximized: false
    property var callbacks: ({})
    property var desiredMixes: ({})
    property int peerRevision: 0
    property alias messageModel: messageStore
    property alias queueModel: queueStore
    property alias memberModel: memberStore
    property alias settingsDialog: connectionDialog
    property alias shortcutsDialog: keyDialog
    property alias leaveDialog: exitDialog
    signal messagesUpdated()
    font.family: onest.name || "sans-serif"
    font.pixelSize: 13
    color: barColor
    palette.window: barColor
    palette.windowText: ink
    palette.base: displayLight ? "#ffffff" : "#202023"
    palette.alternateBase: soft
    palette.text: ink
    palette.button: displayLight ? "#ffffff" : "#242427"
    palette.buttonText: ink
    palette.highlight: displayLight ? "#222225" : "#e8e8ea"
    palette.highlightedText: displayLight ? "#ffffff" : "#171719"
    palette.mid: displayLight ? "#d6d6db" : "#3d3d43"
    palette.midlight: displayLight ? "#f1f1f3" : "#303035"
    palette.dark: displayLight ? "#b5b5bc" : "#111113"
    palette.light: displayLight ? "#ffffff" : "#45454b"
    palette.shadow: "#24000000"
    palette.placeholderText: dim

    FontLoader { id: onest; source: "qrc:/wwatcher/assets/onest.ttf" }
    ListModel { id: messageStore }
    ListModel { id: queueStore }
    ListModel { id: memberStore }
    function tr(value) { return Copy.tr(value,lang) }
    function voiceMessage() {
        var status=voice.status||"",prefix="wwatcher:audio:";
        if(status.indexOf(prefix)!==0)return status;
        var messages={asking:"Разреши доступ к микрофону в окне приложения.",denied:"Микрофон запрещён. Нажми «Микрофон» и разреши доступ.","system-denied":"Микрофон заблокирован системой. Проверь настройки звука.",missing:"Микрофон не найден. Подключи его и повтори.",unavailable:"Микрофон недоступен. Закрой другие приложения с записью и повтори.",unsupported:"Эта сборка не поддерживает микрофон. Обнови приложение.",failed:"Не удалось открыть микрофон. Попробуй ещё раз."};
        return tr(messages[status.slice(prefix.length)]||messages.failed);
    }
    function time(value) { var n=Math.max(0,Math.floor(Number(value)||0));return Math.floor(n/60)+":"+(n%60<10?"0":"")+(n%60) }
    function send(type,args,callback) { feedback="";var id=Client.command(type,args||{});if(callback)callbacks[id]=callback;return id }
    function reconnect() { Client.connectServer(Client.serverUrl) }
    function navigate(value) {
        if(inRoom){page=value;if(width<1100)chatOpen=false}
        else {page=value;if(ready&&s.route!=="home")send("leave",{})}
    }
    function openSource(mode) { sourceIntent=s.sourceVersion||0;sourceMode=mode||"source";sourceOpen=true;page="queue";if(width<1100)chatOpen=false;Qt.callLater(function(){queuePage.focusSource()}) }
    function copyInvite() { feedback=Client.share(room.invitePath)?"Ссылка скопирована":"Не удалось скопировать ссылку";feedbackTimer.restart() }
    function toggleMaximize() { if(visibility===Window.Maximized)showNormal();else showMaximized() }
    function toggleFullscreen() { if(full){if(wasMaximized)showMaximized();else showNormal()}else{wasMaximized=visibility===Window.Maximized;showFullScreen()} }
    function stageCovered() { return settingsOpen||exitDialog.visible||keyDialog.visible||externalDialog.visible||microphoneDialog.visible }
    function overlayOpen() { return stageCovered()||header.menuOpen }
    function shortcutsAllowed() { if(overlayOpen())return false;var item=activeFocusItem;while(item){if(typeof item.cursorPosition==="number"||typeof item.pressed==="boolean"||typeof item.currentIndex==="number")return false;item=item.parent}return true }
    function mix(id,gain,muted) { return desiredMixes[id] || {gain:gain,muted:muted,sequence:0,pending:false} }
    function changeMix(id,patch) {
        var actual=null;for(var i=0;i<members.length;i++)if(members[i].id===id)actual=members[i]
        if(!actual)return
        var previous=mix(id,actual.gain,actual.muted),sequence=previous.sequence+1
        var desired={gain:patch.gain===undefined?previous.gain:Math.max(0,Math.min(1,patch.gain)),muted:patch.muted===undefined?previous.muted:patch.muted,sequence:sequence,pending:true}
        desiredMixes[id]=desired;peerRevision++
        send("peerMix",{id:id,gain:desired.gain,muted:desired.muted},function(reply){if(!reply.ok&&desiredMixes[id]&&desiredMixes[id].sequence===sequence){delete desiredMixes[id];peerRevision++}})
    }
    function syncModel(model,rows,key) {
        var ids={};for(var i=0;i<rows.length;i++)ids[rows[i][key]]=true
        for(var j=model.count-1;j>=0;j--)if(!ids[model.get(j)[key]])model.remove(j)
        for(var n=0;n<rows.length;n++){
            var found=-1;for(var k=n;k<model.count;k++)if(model.get(k)[key]===rows[n][key]){found=k;break}
            if(found<0)model.insert(n,rows[n]);else{if(found!==n)model.move(found,n,1);var old=model.get(n);for(var prop in rows[n])if(old[prop]!==rows[n][prop])model.setProperty(n,prop,rows[n][prop])}
        }
    }
    function updateModels() {
        if(inRoom&&room.id!==currentRoom){currentRoom=room.id;page="watch";sourceOpen=false;desiredMixes={};peerRevision++}
        if(ready&&s.route==="home"&&currentRoom){currentRoom="";page="rooms"}
        var chatRows=[];for(var i=0;i<messages.length;i++)chatRows.push({messageId:messages[i].id,author:messages[i].name||"",body:messages[i].text||"",isSelf:!!messages[i].self})
        var oldLast=messageStore.count?messageStore.get(messageStore.count-1).messageId:"";syncModel(messageStore,chatRows,"messageId");if((messageStore.count?messageStore.get(messageStore.count-1).messageId:"")!==oldLast)messagesUpdated()
        var queueRows=[];for(var q=0;q<queue.length;q++)queueRows.push({entryId:queue[q].id,title:queue[q].title||"",canRemove:!!queue[q].canRemove});syncModel(queueStore,queueRows,"entryId")
        var people=[];for(var m=0;m<members.length;m++){
            var p=members[m],desired=desiredMixes[p.id]
            if(desired&&(!desired.pending||(Math.abs(desired.gain-p.gain)<0.001&&desired.muted===p.muted))){desired.gain=p.gain;desired.muted=p.muted;desired.pending=false;peerRevision++}
            people.push({personId:p.id,displayName:p.name||"",isSelf:!!p.self,isHost:!!p.host,gain:p.gain,muted:!!p.muted})
        }syncModel(memberStore,people,"personId")
    }
    onSnapshotChanged: Qt.callLater(updateModels)
    Component.onCompleted: Qt.callLater(function(){updateModels();root.bootReady=true})
    Timer { id: feedbackTimer; interval:3000;onTriggered:root.feedback="" }
    Connections {
        target: Client
        function onActionFinished(reply) { if(!reply.ok)root.feedback=reply.message||"Не получилось. Попробуй снова.";var callback=root.callbacks[reply.requestId];delete root.callbacks[reply.requestId];if(callback)callback(reply) }
        function onFullscreenRequested(enabled) { if(enabled!==root.full)root.toggleFullscreen() }
        function onExternalRequested(url) { externalDialog.address=String(url);externalDialog.open() }
        function onMicrophoneRequested(origin) { microphoneDialog.origin=origin;microphoneDialog.open() }
    }

    Item {
        id:ambientLayer
        objectName:"ambientLayer"
        anchors.fill:parent
        Rectangle { anchors.fill:parent;color:root.barColor }
        Image { anchors.fill:parent;source:"qrc:/wwatcher/assets/"+(root.light?"light":"dark")+".webp";fillMode:Image.PreserveAspectCrop;opacity:1 }
        VideoOutput { id:fishOutput;objectName:"ambientVideoOutput";anchors.fill:parent;fillMode:VideoOutput.PreserveAspectCrop;opacity:1 }
        MediaPlayer {
            id:fish
            objectName:"ambientPlayer"
            source:"qrc:/wwatcher/assets/"+(root.light?"light":"dark")+".mp4"
            videoOutput:fishOutput
            audioOutput:AudioOutput{muted:true}
            loops:MediaPlayer.Infinite
            autoPlay:false
            readonly property bool shouldAnimate:root.backgroundMotion&&root.visible&&root.visibility!==Window.Minimized&&!root.full
            function reconcile() {
                if(!shouldAnimate){if(playbackState===MediaPlayer.PlayingState)pause();return}
                if(mediaStatus===MediaPlayer.LoadedMedia||mediaStatus===MediaPlayer.BufferedMedia||mediaStatus===MediaPlayer.EndOfMedia)play()
            }
            onShouldAnimateChanged:Qt.callLater(reconcile)
            onSourceChanged:Qt.callLater(reconcile)
            onMediaStatusChanged:Qt.callLater(reconcile)
        }
        Rectangle { anchors.fill:parent;color:root.displayLight?"#bfffffff":"#a6000000" }

    }
    header: TitleBar { app:root;visible:!root.full;height:visible?48:0 }
    footer: Transport { app:root;enabled:!root.settingsOpen;opacity:root.settingsOpen?0:1;Behavior on opacity { NumberAnimation { duration:160 } }visible:root.inRoom;height:visible?102:0 }
    RowLayout {
        anchors.fill:parent
        enabled:!root.settingsOpen
        opacity:root.settingsOpen?0:1
        Behavior on opacity { NumberAnimation { duration:160 } }
        spacing:0
        Sidebar { app:root;visible:!root.full;Layout.preferredWidth:implicitWidth;Layout.fillHeight:true }
        ColumnLayout {
            Layout.fillWidth:true;Layout.fillHeight:true
            spacing:0
            Rectangle {
                visible:root.inRoom&&!root.full
                color:root.panel
                Layout.fillWidth:true;Layout.preferredHeight:64
                RowLayout {
                    anchors.fill:parent;anchors.leftMargin:24;anchors.rightMargin:24;spacing:8
                    Label { text:root.tr(({watch:"Просмотр",queue:"Очередь",people:"Участники",preferences:"Настройки комнаты"})[root.page]||"Комната");font.pixelSize:17;font.weight:Font.DemiBold;Layout.fillWidth:true }
                    AppButton { visible:root.page!=="queue";text:root.tr("Добавить видео");symbol:"plus";enabled:root.room.canControl;onClicked:root.openSource("source") }
                    AppButton { text:root.tr("Чат");symbol:"chat";onClicked:root.chatOpen=!root.chatOpen }
                }
                Rectangle { anchors.bottom:parent.bottom;width:parent.width;height:1;color:root.rule }
            }
            Rectangle {
                visible:root.feedback.length>0||!!(root.s.errors&&(root.s.errors.room||root.s.errors.home))
                color:root.panel
                Layout.fillWidth:true;Layout.preferredHeight:feedbackText.implicitHeight+20
                RowLayout { anchors.fill:parent;anchors.margins:10;Label{id:feedbackText;textFormat:Text.PlainText;text:root.tr(root.feedback)||(root.s.errors?root.s.errors.room||root.s.errors.home:"");wrapMode:Text.Wrap;Layout.fillWidth:true}AppButton{symbol:"close";hint:root.tr("Закрыть");onClicked:root.feedback=""} }
            }
            Item {
                id: workspace
                Layout.fillWidth:true;Layout.fillHeight:true
                property int gap:16
                property int margin:root.full?0:24
                property int innerWidth:width-margin*2
                property int innerHeight:height-margin*2
                property int miniWidth:root.width<1100?230:280
                property bool watching:root.page==="watch"||root.full
                property bool compactChat:root.width<1100&&root.chatOpen&&!watching
                property int previewHeight:root.s.source&&["youtube","rutube","vk"].indexOf(root.s.source.provider)>=0?238:180
                HomePage { app:root;visible:!root.inRoom&&(!root.ready||root.s.route==="home");anchors.fill:parent;anchors.margins:32 }
                ColumnLayout {
                    visible:root.ready&&!root.inRoom&&root.s.route!=="home"
                    anchors.centerIn:parent
                    spacing:20
                    Label{text:root.tr(root.s.route==="invalid"?"Ссылка неполная":"Приглашение в комнату");font.pixelSize:24;font.weight:Font.DemiBold}
                    Label{textFormat:Text.PlainText;text:root.s.gate?root.s.gate.error||"":"";color:root.errorInk;wrapMode:Text.Wrap;Layout.maximumWidth:400}
                    AppButton{text:root.tr("Войти и смотреть");symbol:"play";primary:true;enabled:!!root.s.gate&&root.s.gate.ready;onClicked:root.send("enter",{})}
                    AppButton{text:root.tr("На главную");onClicked:root.send("leave",{})}
                }
                Rectangle {
                    id:mediaBox
                    visible:root.inRoom
                    x:workspace.watching?workspace.margin:workspace.width-workspace.margin-workspace.miniWidth
                    y:workspace.margin
                    width:workspace.watching?workspace.innerWidth-(root.chatOpen&&!root.full?(root.width<1100?260:300)+workspace.gap:0):workspace.miniWidth
                    height:workspace.watching?workspace.innerHeight:workspace.previewHeight
                    color:"transparent"
                    ColumnLayout {
                        anchors.fill:parent;spacing:8
                        RowLayout {
                            visible:!root.full
                            Layout.fillWidth:true;Layout.preferredHeight:26
                            Label{text:root.s.source?root.s.source.title||root.tr("Видео"):root.tr("Видео ещё нет");elide:Text.ElideRight;Layout.fillWidth:true;font.pixelSize:12;textFormat:Text.PlainText}
                            AppButton{visible:!workspace.watching;symbol:"fullscreen";hint:root.tr("К просмотру");compact:true;onClicked:root.navigate("watch")}
                        }
                        Rectangle {
                            id:mediaStage
                            objectName:"mediaStage"
                            Layout.fillWidth:true;Layout.fillHeight:true
                            color:root.s.source?"black":root.panel
                            radius:root.s.source?0:12
                            clip:true
                            EngineView { id:engine;objectName:"mediaEngine";anchors.fill:parent;visible:root.inRoom&&!!root.s.source;covered:root.stageCovered() }
                            ColumnLayout {
                                visible:!root.s.source||(!root.transport.ready&&!root.transport.loading)
                                anchors.centerIn:parent
                                width:Math.min(parent.width-32,400)
                                spacing:16
                                Label{textFormat:Text.PlainText;text:root.s.source?(root.transport.stageTitle||root.tr("Видео ещё не готово")):root.tr("Видео ещё нет");font.pixelSize:workspace.watching?20:14;font.weight:Font.DemiBold;color:root.s.source?"white":root.ink;wrapMode:Text.Wrap;horizontalAlignment:Text.AlignHCenter;Layout.fillWidth:true}
                                Label{textFormat:Text.PlainText;visible:text.length>0;text:root.transport.stageHint||"";color:root.s.source?"#b0b0b7":root.dim;wrapMode:Text.Wrap;horizontalAlignment:Text.AlignHCenter;Layout.fillWidth:true;font.pixelSize:12}
                                AppButton{text:root.tr(root.s.source?"Повторить":"Добавить видео");symbol:root.s.source?"refresh":"plus";enabled:!!root.s.source||root.room.canControl;Layout.alignment:Qt.AlignHCenter;onClicked:root.s.source?root.send("retry",{}):root.openSource("source")}
                                AppButton{visible:!!root.s.source;text:root.tr("Открыть оригинал");Layout.alignment:Qt.AlignHCenter;onClicked:root.send("openOriginal",{})}
                            }
                            BusyIndicator { anchors.centerIn:parent;visible:root.transport.loading===true;running:visible }
                        }
                    }
                }
                Rectangle {
                    id:taskPanel
                    visible:root.inRoom&&!workspace.watching&&!workspace.compactChat
                    x:workspace.margin;y:workspace.margin
                    width:workspace.innerWidth-workspace.miniWidth-workspace.gap
                    height:workspace.innerHeight
                    color:root.panel;radius:12
                    StackLayout {
                        anchors.fill:parent;anchors.margins:24
                        currentIndex:root.page==="queue"?0:root.page==="people"?1:2
                        QueuePage{id:queuePage;app:root}
                        PeoplePage{app:root}
                        RoomPreferences{app:root}
                    }
                }
                ChatPane {
                    app:root
                    visible:root.inRoom&&root.chatOpen&&!root.full
                    x:workspace.watching?mediaBox.x+mediaBox.width+workspace.gap:workspace.compactChat?workspace.margin:mediaBox.x
                    y:workspace.watching||workspace.compactChat?workspace.margin:mediaBox.y+mediaBox.height+workspace.gap
                    width:workspace.watching?(root.width<1100?260:300):workspace.compactChat?taskPanel.width:mediaBox.width
                    height:workspace.watching||workspace.compactChat?workspace.innerHeight:workspace.innerHeight-mediaBox.height-workspace.gap
                }
            }
        }
    }
    AppSettings { id:connectionDialog;app:root }
    Dialog {
        id:exitDialog;title:root.tr("Выйти из комнаты?");modal:true;focus:true;anchors.centerIn:parent
        property var returnFocus:null
        onAboutToShow:returnFocus=root.activeFocusItem
        onOpened:leaveCancel.forceActiveFocus()
        onClosed:Qt.callLater(function(){if(returnFocus&&returnFocus.visible&&returnFocus.enabled)returnFocus.forceActiveFocus()})
        width:Math.min(420,root.width-48);padding:24
        closePolicy:Popup.CloseOnEscape|Popup.CloseOnPressOutside
        background:Rectangle { radius:16;color:root.barColor;border.color:root.rule }
        Overlay.modal:Rectangle { color:"#66000000" }
        header:Label { text:exitDialog.title;color:root.ink;font.pixelSize:20;font.weight:Font.DemiBold;wrapMode:Text.Wrap;padding:24;bottomPadding:0 }
        Label { text:root.tr("Можно вернуться по приглашению.");color:root.dim;wrapMode:Text.Wrap;width:parent.width }
        footer:Item {
            implicitHeight:76
            RowLayout { anchors.right:parent.right;anchors.bottom:parent.bottom;anchors.margins:24;spacing:10
                AppButton { id:leaveCancel;text:root.tr("Отмена");onClicked:exitDialog.reject() }
                AppButton { text:root.tr("Выйти");primary:true;onClicked:exitDialog.accept() }
            }
        }
        onAccepted:root.send("leave",{})
    }
    AppDialog {
        id:keyDialog;app:root;title:root.tr("Горячие клавиши")
        ColumnLayout {
            width:parent.width;spacing:12
            Label { text:root.tr("В комнате");color:root.dim }
            Repeater {
                model:[{key:"Space",label:"Пауза / воспроизведение"},{key:"F",label:"Во весь экран"},{key:"Ctrl+K",label:"Добавить видео"},{key:"Ctrl+Shift+M",label:"Микрофон"},{key:"Esc",label:"Закрыть"}]
                delegate:RowLayout {
                    required property var modelData
                    Layout.fillWidth:true;spacing:20
                    Rectangle { Layout.preferredWidth:118;Layout.preferredHeight:32;radius:7;color:root.soft;border.color:root.rule
                        Label { anchors.centerIn:parent;text:modelData.key;color:root.ink;font.pixelSize:12 }
                    }
                    Label { text:root.tr(modelData.label);color:root.ink;wrapMode:Text.Wrap;Layout.fillWidth:true }
                }
            }
        }
        footer:Item { implicitHeight:76;AppButton { anchors.right:parent.right;anchors.bottom:parent.bottom;anchors.margins:24;text:root.tr("Закрыть");onClicked:keyDialog.close() } }
    }
    Dialog {
        id:externalDialog
        property string address:""
        property bool answered:false
        title:root.tr("Открыть в браузере?");modal:true;anchors.centerIn:parent;width:Math.min(480,root.width-64)
        Label{text:externalDialog.address;textFormat:Text.PlainText;wrapMode:Text.Wrap;width:parent.width}
        footer:DialogButtonBox{Button{text:root.tr("Отмена");DialogButtonBox.buttonRole:DialogButtonBox.RejectRole}Button{text:root.tr("Открыть");DialogButtonBox.buttonRole:DialogButtonBox.AcceptRole}}
        onOpened:answered=false
        onAccepted:{answered=true;Client.answerExternal(true)}
        onRejected:{answered=true;Client.answerExternal(false)}
        onClosed:if(!answered)Client.answerExternal(false)
    }
    AppDialog {
        app:root
        id:microphoneDialog
        property string origin:""
        property bool answered:false
        title:root.tr("Микрофон");modal:true;anchors.centerIn:parent;width:Math.min(480,root.width-64)
        Label{text:root.tr("Разрешить доступ к микрофону?")+"\n"+microphoneDialog.origin;textFormat:Text.PlainText;wrapMode:Text.Wrap;width:parent.width}
        footer:Item { implicitHeight:76;RowLayout { anchors.right:parent.right;anchors.bottom:parent.bottom;anchors.margins:24;spacing:10
            AppButton { text:root.tr("Отмена");onClicked:microphoneDialog.reject() }
            AppButton { text:root.tr("Разрешить");primary:true;onClicked:microphoneDialog.accept() }
        } }
        onOpened:answered=false
        onAccepted:{answered=true;Client.answerMicrophone(true)}
        onRejected:{answered=true;Client.answerMicrophone(false)}
        onClosed:if(!answered)Client.answerMicrophone(false)
    }
    Shortcut{sequence:"Ctrl+K";enabled:root.inRoom&&root.room.canControl&&!root.overlayOpen();onActivated:root.openSource("source")}
    Shortcut{sequence:"Ctrl+Shift+M";enabled:root.inRoom&&!root.overlayOpen();onActivated:root.send("voiceToggle",{})}
    Shortcut{sequence:"Space";enabled:root.inRoom&&root.shortcutsAllowed();onActivated:root.send(root.transport.blocked?"unlock":"playPause",{})}
    Shortcut{sequence:"F";enabled:root.inRoom&&root.shortcutsAllowed();onActivated:root.toggleFullscreen()}
    Shortcut{sequence:"Escape";enabled:root.full&&!root.overlayOpen();onActivated:root.toggleFullscreen()}
    Item {
      parent:Overlay.overlay;anchors.fill:parent;z:100
      Repeater {
        model:[{edge:Qt.LeftEdge|Qt.TopEdge,cursor:Qt.SizeFDiagCursor,x:0,y:0,w:6,h:6},{edge:Qt.RightEdge|Qt.TopEdge,cursor:Qt.SizeBDiagCursor,x:root.width-6,y:0,w:6,h:6},{edge:Qt.LeftEdge|Qt.BottomEdge,cursor:Qt.SizeBDiagCursor,x:0,y:root.height-6,w:6,h:6},{edge:Qt.RightEdge|Qt.BottomEdge,cursor:Qt.SizeFDiagCursor,x:root.width-6,y:root.height-6,w:6,h:6},{edge:Qt.LeftEdge,cursor:Qt.SizeHorCursor,x:0,y:6,w:5,h:root.height-12},{edge:Qt.RightEdge,cursor:Qt.SizeHorCursor,x:root.width-5,y:6,w:5,h:root.height-12},{edge:Qt.TopEdge,cursor:Qt.SizeVerCursor,x:6,y:0,w:root.width-12,h:5},{edge:Qt.BottomEdge,cursor:Qt.SizeVerCursor,x:6,y:root.height-5,w:root.width-12,h:5}]
        delegate:MouseArea{required property var modelData;visible:!root.full&&root.visibility!==Window.Maximized;x:modelData.x;y:modelData.y;width:modelData.w;height:modelData.h;cursorShape:modelData.cursor;onPressed:root.startSystemResize(modelData.edge)}
    }
    }
}
