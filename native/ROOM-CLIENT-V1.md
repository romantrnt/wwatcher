# Native room client v1

This is a presentation/action bridge around the existing room controller. It does not implement a second WS, identity, media or voice stack. The ordinary website is unchanged until an explicit trusted native call to `attach()`.

## Lifecycle

`window.wwatcherClient.attach()` → `{version:1,attached:true}`. Idempotent; closes legacy dialogs, installs engine-only CSS and exposes only the video stage. No CSS mode is enabled from query strings or UA alone.

`snapshot()` → the plain JSON object below. Native owns an origin-guarded 500ms poll, stops it on navigation/destroy, and reattaches after each new trusted document. `dispose()` removes engine-only mode; it does not disconnect media or change roles. A reconnect in the same document does not need another attach. No native or privileged API is exposed to the remote engine.

## Snapshot

All fields are present unless marked nullable. Numbers are finite; arrays/strings are bounded. Messages are user-authored room content rendered as plain text. Transport credentials, member tokens, SDP/ICE, media URLs/IDs and arbitrary backend objects never enter the snapshot.

```
{
 version:1, attached:true, revision:123,
 route:'home'|'gate'|'room'|'invalid',
 room:{id:string|null,title:string,invitePath:string,visibility:'private'|'public',isHost:boolean,canControl:boolean,hostOnly:boolean,autoplay:boolean},
 connection:{connected:boolean,status:string},
 gate:{ready:boolean,error:string},
 source:{provider:string,title:string}|null,
 sourceVersion:integer, // -1 before a room state exists
 transport:{position:number,duration:number,playing:boolean,ready:boolean,blocked:boolean,loading:boolean,status:string,stageTitle:string,stageHint:string},
 queue:[{id:string,title:string,provider:string,canRemove:boolean}], // <=20
 messages:[{id:string,name:string,text:string,self:boolean,at:number}], // <=80
 members:[{id:string,name:string,self:boolean,host:boolean,gain:number,muted:boolean}], // <=64; gain 0..1
 voice:{enabled:boolean,status:string},
 preferences:{language:'ru'|'en'|'zh',theme:'light'|'dark',nickname:string,volume:number,voiceVolume:number,muted:boolean},
 discovery:{status:'loading'|'ready'|'unavailable',onlineUsers:integer|null,rooms:[{id:string,title:string,participants:integer,provider:string}]}, // <=100 public records, no media URLs
 errors:{room:string,source:string,home:string}, busy:boolean
}
```

`id`/message IDs ≤80 chars, title/name ≤128, status/error ≤500, message text ≤500, invitePath only `/r/<24 URL-safe chars>` or empty. `position/duration` are seconds, clamped to 0..31536000; UI may interpolate locally between snapshots but never claim a command succeeded before acknowledgement. `revision` changes when display data changes, not on every poll.

## Commands

`command(request)` synchronously returns `{version:1,requestId,ok,code,message,pending}`. Every request has `version:1`, `requestId` matching `[A-Za-z0-9_-]{1,64}`, and `type` from this table. Unsupported/extra parameters are rejected. No strings are executed as JS/HTML. The native wrapper serializes JSON data into a fixed script calling this function. For direct user playback/voice commands, Electron should invoke the fixed expression with `userGesture:true`.

| type | Additional fields |
| --- | --- |
| create | `visibility:'private'|'public'`, `title:string<=64`, optional `url:string<=2048` |
| join | `invitation:string<=2048`, parsed by the existing same-server invite validator |
| enter | none; only enabled when gate.ready |
| source / queueAdd | `url:string<=2048`, `sourceVersion:integer` |
| queuePlay / queueRemove | `id:string<=80`, `sourceVersion:integer` |
| queueNext / playPause / unlock / retry / resync | `sourceVersion:integer` |
| seek | `position:number` 0..31536000, `sourceVersion:integer` |
| chat | `text:string` 1..500 after trimming |
| voiceToggle | none |
| peerMix | `id:string<=80`, `gain:number` 0..1, `muted:boolean` |
| preferences | `values` object containing only language, theme (`dark`/`light`/`system`), nickname (≤32), volume (0..100), voiceVolume (0..100), muted |
| roomControls | optional boolean `hostOnly`, optional boolean `autoplay`; at least one |
| visibility | `visibility:'private'|'public'`, `title:string<=64` |
| leave | none; navigate to same origin `/` |
| openOriginal | none; explicit action opens the current source through existing native navigation guards; URL is not returned to UI |

Source/transport/queue actions reject stale `sourceVersion`. Existing controller `canControl`, host checks and server authority apply. Commands call controller operations directly, not hidden DOM clicks. `ok:true,pending:true` means accepted locally; the following server snapshot remains authoritative. Async create failures appear in errors.home. A chat draft clears only on ok; source sheets close only on ok. Codes: OK, INVALID_REQUEST, NOT_ATTACHED, UNSUPPORTED, OFFLINE, FORBIDDEN, STALE_SOURCE, NOT_READY, INVALID_SOURCE, INVALID_INVITE, NOT_FOUND, ACTION_FAILED. Messages are localized plain copy with no media URL echoes.

## Android UI contract

`new RoomScreen(Context, WebView existingEngine, RoomScreen.Host)`; public methods `render(JSONObject snapshot)`, `result(JSONObject reply)`, `back():boolean`, `dispose()`.

Host: `command(JSONObject request)`, `share(String invitePath)`, `appSettings()`, `external(String httpsUrl)`, `fullscreen(boolean)`. MainActivity owns WebView, settings, clients, SSL, permissions, evaluateJavascript/loadUrl and polling. RoomScreen never changes those. Main delivers each command callback to `result`. The share path must match the engine's current trusted room; Main constructs its absolute own-origin URL. External is reserved for fixed help/repository links; source recovery uses openOriginal.

RoomScreen reparents the existing WebView into its stage. Home/gate/invalid: engine stays attached but stage is hidden; the native page owns the visible UI. Compact room: width-matched16:9 stage, native transport, active native workspace and navigation bar. Expanded width: video workspace left, active page right, navigation rail. WebView fills its stage, engine CSS fills its viewport. Snapshots do not rebuild input fields or reset focus, IME, draft, source form or scroll. Back closes native sheet, fullscreen, then secondary page; false allows native fallback. dispose dismisses owned sheets and detaches, never destroys the Main-owned engine. Native icons use approved Lucide paths/Material components, no text glyph stand-ins.

## Desktop UI contract

Local bootstrap: `native/desktop/room.html?language=ru|en|zh`, root `#native-room-root`, local `room.js`/`room.css`, no remote scripts. Local Knowns workspace is the main UI; remote sandboxed WebContentsView is only the stage. `window.wwatcherDesktop` is installed by exact-local preload:

- `subscribe(callback) -> unsubscribe`: events `{kind:'state',snapshot}`, `{kind:'result',result}`, `{kind:'window',fullscreen:boolean}`, `{kind:'error',code,message}`. Publish latest state immediately after subscription.
- `command(request) -> Promise<reply>`; strict v1 validation in both main and engine.
- `stageBounds({x,y,width,height,visible})`: CSS pixels relative to local content viewport. Main validates finite bounds, clamps to content/DPI and hides on invalid/out-of-bounds. UI hides the stage only when an overlay would intersect it; the right-side participant/preferences inspector does not intersect the stage and keeps it visible.
- `share(invitePath,mode:'copy'|'share')`, `settings()`, `fullscreen(boolean)`; main validates own room path and every privileged action.

The local root reports stage bounds using ResizeObserver plus window resize. Main owns window controls and engine navigation; engine has no privileged IPC. Keyboard shortcuts ignore input/editable/menu/dialog/slider focus. Local UI preserves draft, scroll and source edits across snapshots. A dead/invalid engine keeps native connection/settings access available. No changes to Roman's manual Android/QA origin/profile are authorized by this contract.
