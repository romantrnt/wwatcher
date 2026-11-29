import QtQuick
import QtWebEngine
import Wwatcher.Native 1.0
Item {
 id: host
 property bool covered: false
 property var pendingMicrophone: null
 WebEngineProfile {
  id: privateProfile
  storageName: "wwatcher"
  offTheRecord: false
  persistentStoragePath: Client.profilePath + "/web"
  cachePath: Client.profilePath + "/cache"
  persistentPermissionsPolicy: WebEngineProfile.PersistentPermissionsPolicy.AskEveryTime
  Component.onCompleted: httpUserAgent = httpUserAgent + Client.userAgentSuffix
  onDownloadRequested: function(download) { download.cancel() }
 }
 WebEngineView {
  id: view
  anchors.fill: parent
  profile: privateProfile
  url: Client.serverUrl
  backgroundColor: "transparent"
  opacity: Client.snapshot.route === "room" && Client.snapshot.attached === true ? 1 : 0
  lifecycleState: WebEngineView.Active
  settings.localContentCanAccessFileUrls: false
  settings.localContentCanAccessRemoteUrls: false
  settings.javascriptCanAccessClipboard: false
  settings.allowRunningInsecureContent: false
  settings.fullScreenSupportEnabled: true
  // Playback is controlled by native Qt actions, not DOM click events.
  settings.playbackRequiresUserGesture: false
  settings.focusOnNavigationEnabled: false
  onNavigationRequested: function(request) {
   if (request.isMainFrame) {
    if (!Client.ownOrigin(request.url)) { request.reject();Client.requestExternal(request.url) }
    else Client.pageNavigationRequested(request.url)
   }
  }
  onCertificateError: function(error) { error.rejectCertificate(); Client.pageFailed() }
  onUrlChanged: Client.pageLocationChanged(view.url)
  onLoadingChanged: function(info) {
   if (info.status === WebEngineView.LoadStartedStatus) { Client.pageStarted(view.url) }
   else if (info.status === WebEngineView.LoadSucceededStatus) Client.pageReady(view.url)
   else if (info.status === WebEngineView.LoadFailedStatus) Client.pageFailed()
  }
  onPermissionRequested: function(permission) {
   if (permission.permissionType !== WebEnginePermission.PermissionType.MediaAudioCapture || !Client.requestMicrophone(permission.origin)) permission.deny()
   else host.pendingMicrophone = permission
  }
  onNewWindowRequested: function(request) { Client.requestExternal(request.requestedUrl) }
  onFullScreenRequested: function(request) { if (Client.ownOrigin(view.url)) { request.accept(); Client.notifyFullscreen(request.toggleOn) } else request.reject() }
 }
 Connections {
  target: Client
  function onReloadRequested() { if (view.url === Client.serverUrl) view.reload() }
  function onEvaluateRequested(ticket, source) {
   if (!Client.ownOrigin(view.url)) return
   view.runJavaScript(source, function(value) { Client.scriptResult(ticket, typeof value === "string" ? value : "null", view.url) })
  }
  function onPlaybackConsent() { if (Client.ownOrigin(view.url)) view.settings.playbackRequiresUserGesture = false }
  function onMicrophoneDecision(allow) { const request = host.pendingMicrophone; host.pendingMicrophone = null; if (request) { if (allow && Client.ownOrigin(view.url)) request.grant(); else request.deny() } }
 }
}
